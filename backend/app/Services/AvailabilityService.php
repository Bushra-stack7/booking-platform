<?php

namespace App\Services;

use App\Enums\AppointmentStatus;
use App\Models\Business;
use App\Models\Service;
use Carbon\CarbonImmutable;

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

        $blockingAppointments = $business->appointments()
            ->whereIn('status', AppointmentStatus::blockingValues())
            ->where('starts_at', '<', $dayEndUtc)
            ->where('ends_at', '>', $dayStartUtc)
            ->get(['starts_at', 'ends_at']);

        $minStartUtc = $nowUtc->addMinutes($business->booking_lead_time_minutes);
        $maxEndUtc = $nowUtc->addDays($business->max_advance_booking_days)->setTimezone($tz)->endOfDay()->utc();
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
     * Check whether a UTC candidate window overlaps any range collection.
     *
     * @param  iterable<object{starts_at: CarbonImmutable|\Carbon\Carbon, ends_at: CarbonImmutable|\Carbon\Carbon}>  $ranges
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
