<?php

namespace App\Policies;

use App\Enums\BusinessStatus;
use App\Models\Business;
use App\Models\User;

class BusinessPolicy
{
    public function view(User $user, Business $business): bool
    {
        return $business->status === BusinessStatus::Approved
            || $business->owner_id === $user->id
            || $user->isAdmin();
    }

    public function create(User $user): bool
    {
        return $user->isBusinessOwner();
    }

    public function update(User $user, Business $business): bool
    {
        return $user->isBusinessOwner() && $business->owner_id === $user->id;
    }

    public function manage(User $user, Business $business): bool
    {
        return $user->isBusinessOwner() && $business->owner_id === $user->id;
    }
}
