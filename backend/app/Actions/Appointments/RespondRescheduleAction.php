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

class RespondRescheduleAction
{
    public function __construct(
        private readonly AvailabilityService $availabilityService,
    ) {}

    /**
     * @throws InvalidStateTransitionException
     * @throws SlotUnavailableException
     * @throws ValidationException
     */
    public function approve(
        Appointment $appointment,
        User $actor,
        ?string $note = null,
        ?CarbonImmutable $now = null,
    ): Appointment {
        $nowUtc = ($now ?? CarbonImmutable::now('UTC'))->utc();

        return DB::transaction(function () use ($appointment, $actor, $note, $nowUtc): Appointment {
            $lockedBusiness = Business::query()->whereKey($appointment->business_id)->lockForUpdate()->firstOrFail();
            $locked = Appointment::query()->whereKey($appointment->id)->lockForUpdate()->firstOrFail();

            if (! $locked->status->isBlocking() || $locked->reschedule_status !== RescheduleStatus::Pending) {
                throw new InvalidStateTransitionException(
                    'There is no pending reschedule request for this appointment.',
                );
            }

            if ($locked->reschedule_requested_starts_at === null || $locked->reschedule_requested_ends_at === null) {
                throw new InvalidStateTransitionException(
                    'Reschedule target window is missing.',
                );
            }

            $requestedStartUtc = CarbonImmutable::parse($locked->reschedule_requested_starts_at)->utc();
            $requestedEndUtc = CarbonImmutable::parse($locked->reschedule_requested_ends_at)->utc();

            $this->availabilityService->assertValidBookingWindow(
                $lockedBusiness,
                $requestedStartUtc,
                $requestedEndUtc,
                $nowUtc,
                'requested_starts_at',
            );

            $this->availabilityService->assertNoConflicts(
                $lockedBusiness,
                $locked->client_id,
                $requestedStartUtc,
                $requestedEndUtc,
                $locked->id,
                'requested_starts_at',
            );

            $previousStartsAt = $locked->starts_at?->toIso8601String();
            $locked->starts_at = $requestedStartUtc;
            $locked->ends_at = $requestedEndUtc;
            $locked->reschedule_status = RescheduleStatus::Approved;
            $locked->reschedule_responded_at = $nowUtc;
            $locked->reschedule_response_note = $note;
            $locked->save();

            AppointmentStatusHistory::create([
                'appointment_id' => $locked->id,
                'from_status' => $locked->status->value,
                'to_status' => $locked->status->value,
                'changed_by' => $actor->id,
                'reason' => $note ? "Reschedule approved: {$note}" : 'Reschedule request approved by business owner',
                'metadata' => [
                    'event' => 'reschedule_approved',
                    'previous_starts_at' => $previousStartsAt,
                    'new_starts_at' => $requestedStartUtc->toIso8601String(),
                ],
            ]);

            return $locked->load(['business', 'service', 'client', 'statusHistories.changedByUser']);
        });
    }

    /**
     * @throws InvalidStateTransitionException
     */
    public function reject(
        Appointment $appointment,
        User $actor,
        ?string $note = null,
        ?CarbonImmutable $now = null,
    ): Appointment {
        $nowUtc = ($now ?? CarbonImmutable::now('UTC'))->utc();

        return DB::transaction(function () use ($appointment, $actor, $note, $nowUtc): Appointment {
            $locked = Appointment::query()->whereKey($appointment->id)->lockForUpdate()->firstOrFail();

            if (! $locked->status->isBlocking() || $locked->reschedule_status !== RescheduleStatus::Pending) {
                throw new InvalidStateTransitionException(
                    'There is no pending reschedule request for this appointment.',
                );
            }

            $locked->reschedule_status = RescheduleStatus::Rejected;
            $locked->reschedule_responded_at = $nowUtc;
            $locked->reschedule_response_note = $note;
            $locked->save();

            AppointmentStatusHistory::create([
                'appointment_id' => $locked->id,
                'from_status' => $locked->status->value,
                'to_status' => $locked->status->value,
                'changed_by' => $actor->id,
                'reason' => $note ? "Reschedule declined: {$note}" : 'Reschedule request declined by business owner',
                'metadata' => [
                    'event' => 'reschedule_rejected',
                ],
            ]);

            return $locked->load(['business', 'service', 'client', 'statusHistories.changedByUser']);
        });
    }
}
