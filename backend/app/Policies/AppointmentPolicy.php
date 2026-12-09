<?php

namespace App\Policies;

use App\Models\Appointment;
use App\Models\User;

class AppointmentPolicy
{
    public function view(User $user, Appointment $appointment): bool
    {
        return $appointment->client_id === $user->id
            || $appointment->business->owner_id === $user->id
            || $user->isAdmin();
    }

    public function cancel(User $user, Appointment $appointment): bool
    {
        return $appointment->client_id === $user->id
            || $appointment->business->owner_id === $user->id
            || $user->isAdmin();
    }

    public function reschedule(User $user, Appointment $appointment): bool
    {
        return $appointment->client_id === $user->id;
    }

    public function manageAsOwner(User $user, Appointment $appointment): bool
    {
        return $user->isBusinessOwner() && $appointment->business->owner_id === $user->id;
    }
}
