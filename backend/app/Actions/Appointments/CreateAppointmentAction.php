<?php

namespace App\Actions\Appointments;

use App\Enums\AppointmentStatus;
use App\Exceptions\SlotUnavailableException;
use App\Models\Appointment;
use App\Models\AppointmentStatusHistory;
use App\Models\Business;
use App\Models\Service;
use App\Models\User;
use App\Services\AvailabilityService;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class CreateAppointmentAction
{
    public function __construct(
        private readonly AvailabilityService $availabilityService,
    ) {}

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

        $this->availabilityService->assertValidBookingWindow($business, $startsAtUtc, $endsAtUtc, $nowUtc);

        return DB::transaction(function () use ($business, $service, $client, $startsAtUtc, $endsAtUtc, $data, $nowUtc): Appointment {
            // Use client-then-business lock order for every booking write.
            User::query()->whereKey($client->id)->lockForUpdate()->firstOrFail();

            // Serialize concurrent booking writes per business using pessimistic row lock.
            $lockedBusiness = Business::query()->whereKey($business->id)->lockForUpdate()->firstOrFail();

            $this->availabilityService->assertNoConflicts(
                $lockedBusiness,
                $client->id,
                $startsAtUtc,
                $endsAtUtc,
            );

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
        }, 3);
    }

    private function generateReferenceCode(): string
    {
        do {
            $code = 'BK-'.strtoupper(Str::random(8));
        } while (Appointment::query()->where('reference_code', $code)->exists());

        return $code;
    }
}
