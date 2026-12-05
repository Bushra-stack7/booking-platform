<?php

namespace App\Policies;

use App\Models\Business;
use App\Models\Service;
use App\Models\User;

class ServicePolicy
{
    public function create(User $user, Business $business): bool
    {
        return $user->isBusinessOwner() && $business->owner_id === $user->id;
    }

    public function update(User $user, Service $service): bool
    {
        return $user->isBusinessOwner() && $service->business->owner_id === $user->id;
    }

    public function delete(User $user, Service $service): bool
    {
        return $user->isBusinessOwner() && $service->business->owner_id === $user->id;
    }
}
