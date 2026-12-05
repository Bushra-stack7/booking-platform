<?php

namespace App\Actions\Appointments;

use App\Enums\AppointmentStatus;
use App\Exceptions\SlotUnavailableException;
use App\Models\Appointment;
use App\Models\AppointmentStatusHistory;
use App\Models\Business;
use App\Models\Service;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class CreateAppointmentAction
{
    /**
     * @param  array{business_id: int, service_id: int, starts_at: string, client_notes?: string|null}  $data
     *
     * @throws SlotUnavailableException
     * @throws ValidationException
     */
    public function execute(User $client, array $data, ?CarbonImmutable $now = null): Appointment
    {
        $business = Business::query()->findOrFail($data['business_id']);
        if (! $business->isApproved()) {
            throw ValidationException::withMessages([
                'business_id' => ['This business is not currently accepting bookings.'],
            ]);
        }

        $service = Service::query()
            ->where('id', $data['service_id'])
            ->where('business_id', $business->id)
            ->where('is_active', true)
            ->first();

        if ($service === null) {
            throw ValidationException::withMessages([
                'service_id' => ['The selected service is unavailable for this business.'],
            ]);
        }

        $nowUtc = ($now ?? CarbonImmutable::now('UTC'))->utc();
        $startsAtUtc = CarbonImmutable::parse($data['starts_at'])->utc();
        $endsAtUtc = $startsAtUtc->addMinutes($service->duration_minutes);

        $this->validateBookingWindow($business, $startsAtUtc, $endsAtUtc, $nowUtc);

        return DB::transaction(function () use ($business, $service, $client, $startsAtUtc, $endsAtUtc, $data, $nowUtc): Appointment {
            // Serialize concurrent booking writes per business using pessimistic row lock.
            $lockedBusiness = Business::query()->whereKey($business->id)->lockForUpdate()->firstOrFail();

            $hasTimeOffOverlap = $lockedBusiness->timeOffs()
                ->where('starts_at', '<', $endsAtUtc)
                ->where('ends_at', '>', $startsAtUtc)
                ->exists();

            if ($hasTimeOffOverlap) {
                throw new SlotUnavailableException('The business is unavailable during the selected time.');
            }

            $hasAppointmentOverlap = $lockedBusiness->appointments()
                ->whereIn('status', AppointmentStatus::blockingValues())
                ->where('starts_at', '<', $endsAtUtc)
                ->where('ends_at', '>', $startsAtUtc)
                ->exists();

            if ($hasAppointmentOverlap) {
                throw new SlotUnavailableException('The selected time slot is already booked.');
            }

            $initialStatus = $lockedBusiness->auto_confirm_bookings
                ? AppointmentStatus::Confirmed
                : AppointmentStatus::Pending;

            $appointment = new Appointment([
                'client_notes' => $data['client_notes'] ?? null,
            ]);

            $appointment->reference_code = $this->generateReferenceCode();
            $appointment->business_id = $lockedBusiness->id;
            $appointment->service_id = $service->id;
            $appointment->client_id = $client->id;
            $appointment->service_name_snapshot = $service->name;
            $appointment->duration_minutes_snapshot = $service->duration_minutes;
            $appointment->price_cents_snapshot = $service->price_cents;
            $appointment->currency_snapshot = $service->currency;
            $appointment->starts_at = $startsAtUtc;
            $appointment->ends_at = $endsAtUtc;
            $appointment->status = $initialStatus;
            $appointment->confirmed_at = $initialStatus === AppointmentStatus::Confirmed ? $nowUtc : null;
            $appointment->save();

            AppointmentStatusHistory::create([
                'appointment_id' => $appointment->id,
                'from_status' => null,
                'to_status' => $initialStatus->value,
                'changed_by' => $client->id,
                'reason' => $initialStatus === AppointmentStatus::Confirmed
                    ? 'Auto-confirmed upon booking'
                    : 'Booking created by client',
            ]);

            return $appointment->load(['business', 'service', 'statusHistories.changedByUser']);
        });
    }

    /**
     * @throws ValidationException
     */
    private function validateBookingWindow(
        Business $business,
        CarbonImmutable $startsAtUtc,
        CarbonImmutable $endsAtUtc,
        CarbonImmutable $nowUtc,
    ): void {
        $tz = $business->timezone ?: 'UTC';
        $minStartUtc = $nowUtc->addMinutes($business->booking_lead_time_minutes);

        if ($startsAtUtc->lt($minStartUtc)) {
            throw ValidationException::withMessages([
                'starts_at' => ["Appointments must be booked at least {$business->booking_lead_time_minutes} minutes in advance."],
            ]);
        }

        $maxEndUtc = $nowUtc->addDays($business->max_advance_booking_days)->setTimezone($tz)->endOfDay()->utc();
        if ($startsAtUtc->gt($maxEndUtc)) {
            throw ValidationException::withMessages([
                'starts_at' => ["Appointments cannot be booked more than {$business->max_advance_booking_days} days in advance."],
            ]);
        }

        $localStart = $startsAtUtc->setTimezone($tz);
        $localEnd = $endsAtUtc->setTimezone($tz);

        if ($localStart->toDateString() !== $localEnd->toDateString()) {
            throw ValidationException::withMessages([
                'starts_at' => ['Appointment cannot cross midnight in the business timezone.'],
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
                'starts_at' => ['The selected time falls outside the business working hours or slot schedule.'],
            ]);
        }
    }

    private function generateReferenceCode(): string
    {
        do {
            $code = 'BK-'.strtoupper(Str::random(8));
        } while (Appointment::query()->where('reference_code', $code)->exists());

        return $code;
    }
}
