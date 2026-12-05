<?php

namespace App\Actions\Appointments;

use App\Enums\AppointmentStatus;
use App\Exceptions\InvalidStateTransitionException;
use App\Models\Appointment;
use App\Models\AppointmentStatusHistory;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

class TransitionAppointmentStatusAction
{
    /**
     * @throws InvalidStateTransitionException
     */
    public function execute(
        Appointment $appointment,
        AppointmentStatus $targetStatus,
        User $actor,
        ?string $reason = null,
    ): Appointment {
        return DB::transaction(function () use ($appointment, $targetStatus, $actor, $reason): Appointment {
            $locked = Appointment::query()->whereKey($appointment->id)->lockForUpdate()->firstOrFail();
            $fromStatus = $locked->status;

            if (! $fromStatus->canTransitionTo($targetStatus)) {
                throw new InvalidStateTransitionException(
                    "Cannot transition appointment from '{$fromStatus->value}' to '{$targetStatus->value}'.",
                );
            }

            if (
                $targetStatus === AppointmentStatus::Cancelled
                && $actor->id === $locked->client_id
                && $locked->business->owner_id !== $actor->id
                && ! $actor->isAdmin()
                && CarbonImmutable::now('UTC')->gte($locked->starts_at)
            ) {
                throw new InvalidStateTransitionException(
                    'Past or already-started appointments cannot be cancelled by the client.',
                );
            }

            $now = CarbonImmutable::now('UTC');
            $locked->status = $targetStatus;

            if ($targetStatus === AppointmentStatus::Confirmed) {
                $locked->confirmed_at = $now;
            }

            if ($targetStatus === AppointmentStatus::Cancelled) {
                $locked->cancelled_at = $now;
                $locked->cancelled_by = $actor->id;
                $locked->cancellation_reason = $reason;
            }

            $locked->save();

            AppointmentStatusHistory::create([
                'appointment_id' => $locked->id,
                'from_status' => $fromStatus->value,
                'to_status' => $targetStatus->value,
                'changed_by' => $actor->id,
                'reason' => $reason,
            ]);

            return $locked->load(['business', 'service', 'client', 'statusHistories.changedByUser']);
        });
    }
}
