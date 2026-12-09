<?php

namespace App\Actions\Appointments;

use App\Enums\RescheduleStatus;
use App\Exceptions\InvalidStateTransitionException;
use App\Exceptions\SlotUnavailableException;
use App\Models\Appointment;
use App\Models\AppointmentStatusHistory;
use App\Models\Business;
use App\Models\User;
use App\Services\AvailabilityService;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class RequestRescheduleAction
{
    public function __construct(
        private readonly AvailabilityService $availabilityService,
    ) {}

    /**
     * @param  array{requested_starts_at: string, reason?: string|null}  $data
     *
     * @throws InvalidStateTransitionException
     * @throws SlotUnavailableException
     * @throws ValidationException
     */
    public function execute(
        Appointment $appointment,
        User $client,
        array $data,
        ?CarbonImmutable $now = null,
    ): Appointment {
        $nowUtc = ($now ?? CarbonImmutable::now('UTC'))->utc();

        if (! $appointment->status->isBlocking()) {
            throw new InvalidStateTransitionException(
                'Only pending or confirmed appointments can be rescheduled.',
            );
        }

        if ($nowUtc->gte($appointment->starts_at)) {
            throw new InvalidStateTransitionException(
                'Past or already-started appointments cannot be rescheduled.',
            );
        }

        $business = $appointment->business()->firstOrFail();
        if (! $business->isApproved()) {
            throw ValidationException::withMessages([
                'requested_starts_at' => ['This business is not currently accepting schedule changes.'],
            ]);
        }

        $requestedStartUtc = CarbonImmutable::parse($data['requested_starts_at'])->utc();
        if ($requestedStartUtc->equalTo(CarbonImmutable::parse($appointment->starts_at)->utc())) {
            throw ValidationException::withMessages([
                'requested_starts_at' => ['Please choose a different date or time from your current appointment.'],
            ]);
        }

        $requestedEndUtc = $requestedStartUtc->addMinutes($appointment->duration_minutes_snapshot);

        $this->availabilityService->assertValidBookingWindow(
            $business,
            $requestedStartUtc,
            $requestedEndUtc,
            $nowUtc,
            'requested_starts_at',
        );

        return DB::transaction(function () use ($appointment, $business, $client, $requestedStartUtc, $requestedEndUtc, $data, $nowUtc): Appointment {
            $lockedBusiness = Business::query()->whereKey($business->id)->lockForUpdate()->firstOrFail();
            $locked = Appointment::query()->whereKey($appointment->id)->lockForUpdate()->firstOrFail();

            if (! $locked->status->isBlocking()) {
                throw new InvalidStateTransitionException(
                    'Only pending or confirmed appointments can be rescheduled.',
                );
            }

            $this->availabilityService->assertNoConflicts(
                $lockedBusiness,
                $client->id,
                $requestedStartUtc,
                $requestedEndUtc,
                $locked->id,
                'requested_starts_at',
            );

            $locked->reschedule_status = RescheduleStatus::Pending;
            $locked->reschedule_requested_starts_at = $requestedStartUtc;
            $locked->reschedule_requested_ends_at = $requestedEndUtc;
            $locked->reschedule_reason = $data['reason'] ?? null;
            $locked->reschedule_requested_at = $nowUtc;
            $locked->reschedule_responded_at = null;
            $locked->reschedule_response_note = null;
            $locked->save();

            $reasonText = ! empty($data['reason']) ? $data['reason'] : null;

            AppointmentStatusHistory::create([
                'appointment_id' => $locked->id,
                'from_status' => $locked->status->value,
                'to_status' => $locked->status->value,
                'changed_by' => $client->id,
                'reason' => $reasonText !== null
                    ? "Reschedule requested: {$reasonText}"
                    : 'Reschedule requested by client',
                'metadata' => [
                    'event' => 'reschedule_requested',
                    'requested_starts_at' => $requestedStartUtc->toIso8601String(),
                    'requested_ends_at' => $requestedEndUtc->toIso8601String(),
                ],
            ]);

            return $locked->load(['business', 'service', 'client', 'statusHistories.changedByUser']);
        });
    }
}
