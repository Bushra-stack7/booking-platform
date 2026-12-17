<?php

namespace App\Services;

use App\Enums\AppointmentStatus;
use App\Exceptions\SlotUnavailableException;
use App\Models\Appointment;
use App\Models\Business;
use App\Models\Service;
use Carbon\Carbon;
use Carbon\CarbonImmutable;
use Illuminate\Validation\ValidationException;

class AvailabilityService
{
    /**
     * Compute available booking slots for a service on a given local business date (YYYY-MM-DD).
     *
     * @return array<int, array{starts_at: string, ends_at: string, local_start: string, local_end: string}>
     */
    public function getAvailableSlots(
        Business $business,
        Service $service,
        string $dateYmd,
        ?CarbonImmutable $now = null,
        ?int $excludeAppointmentId = null,
    ): array {
        if (! $business->isApproved() || $service->business_id !== $business->id || ! $service->is_active) {
            return [];
        }

        $tz = $business->timezone ?: 'UTC';
        $nowUtc = ($now ?? CarbonImmutable::now('UTC'))->utc();
        $localDate = CarbonImmutable::createFromFormat('Y-m-d', $dateYmd, $tz)?->startOfDay();

        if ($localDate === null) {
            return [];
        }

        $todayLocal = $nowUtc->setTimezone($tz)->startOfDay();
        $maxDateLocal = $todayLocal->addDays($business->max_advance_booking_days);

        if ($localDate->lt($todayLocal) || $localDate->gt($maxDateLocal)) {
            return [];
        }

        $dayOfWeek = $localDate->dayOfWeek;
        $shifts = $business->workingHours()
            ->where('day_of_week', $dayOfWeek)
            ->where('is_closed', false)
            ->orderBy('start_time')
            ->get();

        if ($shifts->isEmpty()) {
            return [];
        }

        $dayStartUtc = $localDate->startOfDay()->utc();
        $dayEndUtc = $localDate->endOfDay()->utc();

        $timeOffs = $business->timeOffs()
            ->where('starts_at', '<', $dayEndUtc)
            ->where('ends_at', '>', $dayStartUtc)
            ->get(['starts_at', 'ends_at']);

        $blockingQuery = $business->appointments()
            ->whereIn('status', AppointmentStatus::blockingValues())
            ->where('starts_at', '<', $dayEndUtc)
            ->where('ends_at', '>', $dayStartUtc);

        if ($excludeAppointmentId !== null) {
            $blockingQuery->where('id', '!=', $excludeAppointmentId);
        }

        $blockingAppointments = $blockingQuery->get(['starts_at', 'ends_at']);

        $minStartUtc = $nowUtc->addMinutes($business->booking_lead_time_minutes);
        $maxEndUtc = $maxDateLocal->endOfDay()->utc();
        $interval = max(5, (int) $business->slot_interval_minutes);
        $duration = (int) $service->duration_minutes;

        $slots = [];

        foreach ($shifts as $shift) {
            $shiftStartLocal = $localDate->setTimeFromTimeString((string) $shift->start_time);
            $shiftEndLocal = $localDate->setTimeFromTimeString((string) $shift->end_time);

            for ($cursor = $shiftStartLocal; $cursor->addMinutes($duration)->lte($shiftEndLocal); $cursor = $cursor->addMinutes($interval)) {
                $slotEndLocal = $cursor->addMinutes($duration);
                $slotStartUtc = $cursor->utc();
                $slotEndUtc = $slotEndLocal->utc();

                if ($slotStartUtc->lt($minStartUtc) || $slotStartUtc->gt($maxEndUtc)) {
                    continue;
                }

                if ($this->overlapsAny($slotStartUtc, $slotEndUtc, $timeOffs)) {
                    continue;
                }

                if ($this->overlapsAny($slotStartUtc, $slotEndUtc, $blockingAppointments)) {
                    continue;
                }

                $slots[] = [
                    'starts_at' => $slotStartUtc->toIso8601String(),
                    'ends_at' => $slotEndUtc->toIso8601String(),
                    'local_start' => $cursor->format('H:i'),
                    'local_end' => $slotEndLocal->format('H:i'),
                ];
            }
        }

        return $slots;
    }

    /**
     * Validate that a UTC booking window respects lead time, advance window, business hours, and slot grid.
     *
     * @throws ValidationException
     */
    public function assertValidBookingWindow(
        Business $business,
        CarbonImmutable $startsAtUtc,
        CarbonImmutable $endsAtUtc,
        CarbonImmutable $nowUtc,
        string $field = 'starts_at',
    ): void {
        $tz = $business->timezone ?: 'UTC';
        $minStartUtc = $nowUtc->addMinutes($business->booking_lead_time_minutes);

        if ($startsAtUtc->lt($minStartUtc)) {
            throw ValidationException::withMessages([
                $field => ["Appointments must be booked at least {$business->booking_lead_time_minutes} minutes in advance."],
            ]);
        }

        $maxEndUtc = $nowUtc
            ->setTimezone($tz)
            ->startOfDay()
            ->addDays($business->max_advance_booking_days)
            ->endOfDay()
            ->utc();

        if ($startsAtUtc->gt($maxEndUtc)) {
            throw ValidationException::withMessages([
                $field => ["Appointments cannot be booked more than {$business->max_advance_booking_days} days in advance."],
            ]);
        }

        $localStart = $startsAtUtc->setTimezone($tz);
        $localEnd = $endsAtUtc->setTimezone($tz);

        if ($localStart->toDateString() !== $localEnd->toDateString()) {
            throw ValidationException::withMessages([
                $field => ['Appointment cannot cross midnight in the business timezone.'],
            ]);
        }

        $shifts = $business->workingHours()
            ->where('day_of_week', $localStart->dayOfWeek)
            ->where('is_closed', false)
            ->get();

        $interval = max(5, (int) $business->slot_interval_minutes);
        $fitsInsideWorkingHours = false;

        foreach ($shifts as $shift) {
            $shiftStart = $localStart->startOfDay()->setTimeFromTimeString((string) $shift->start_time);
            $shiftEnd = $localStart->startOfDay()->setTimeFromTimeString((string) $shift->end_time);

            if ($localStart->gte($shiftStart) && $localEnd->lte($shiftEnd)) {
                $offsetMinutes = (int) $shiftStart->diffInMinutes($localStart, false);
                if (
                    $localStart->second === 0
                    && $offsetMinutes % $interval === 0
                    && $shiftStart->addMinutes($offsetMinutes)->equalTo($localStart)
                ) {
                    $fitsInsideWorkingHours = true;
                    break;
                }
            }
        }

        if (! $fitsInsideWorkingHours) {
            throw ValidationException::withMessages([
                $field => ['The selected time falls outside the business working hours or slot schedule.'],
            ]);
        }
    }

    /**
     * Assert that no time-offs, business appointments, or client appointments overlap the requested window.
     *
     * @throws SlotUnavailableException
     */
    public function assertNoConflicts(
        Business $lockedBusiness,
        int $clientId,
        CarbonImmutable $startsAtUtc,
        CarbonImmutable $endsAtUtc,
        ?int $excludeAppointmentId = null,
        string $field = 'starts_at',
    ): void {
        $hasTimeOffOverlap = $lockedBusiness->timeOffs()
            ->where('starts_at', '<', $endsAtUtc)
            ->where('ends_at', '>', $startsAtUtc)
            ->exists();

        if ($hasTimeOffOverlap) {
            throw new SlotUnavailableException('The business is unavailable during the selected time.', $field);
        }

        $businessOverlapQuery = $lockedBusiness->appointments()
            ->whereIn('status', AppointmentStatus::blockingValues())
            ->where('starts_at', '<', $endsAtUtc)
            ->where('ends_at', '>', $startsAtUtc);

        if ($excludeAppointmentId !== null) {
            $businessOverlapQuery->where('id', '!=', $excludeAppointmentId);
        }

        if ($businessOverlapQuery->exists()) {
            throw new SlotUnavailableException('The selected time slot is already booked.', $field);
        }

        $clientOverlapQuery = Appointment::query()
            ->where('client_id', $clientId)
            ->whereIn('status', AppointmentStatus::blockingValues())
            ->where('starts_at', '<', $endsAtUtc)
            ->where('ends_at', '>', $startsAtUtc);

        if ($excludeAppointmentId !== null) {
            $clientOverlapQuery->where('id', '!=', $excludeAppointmentId);
        }

        if ($clientOverlapQuery->exists()) {
            throw new SlotUnavailableException('You already have another appointment scheduled during this time.', $field);
        }
    }

    /**
     * Check whether a UTC candidate window overlaps any range collection.
     *
     * @param  iterable<object{starts_at: CarbonImmutable|Carbon, ends_at: CarbonImmutable|Carbon}>  $ranges
     */
    private function overlapsAny(CarbonImmutable $startUtc, CarbonImmutable $endUtc, iterable $ranges): bool
    {
        foreach ($ranges as $range) {
            $rangeStart = CarbonImmutable::parse($range->starts_at)->utc();
            $rangeEnd = CarbonImmutable::parse($range->ends_at)->utc();

            if ($rangeStart->lt($endUtc) && $rangeEnd->gt($startUtc)) {
                return true;
            }
        }

        return false;
    }
}
