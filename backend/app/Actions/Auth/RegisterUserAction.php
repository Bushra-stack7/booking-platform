<?php

namespace App\Actions\Auth;

use App\Enums\UserRole;
use App\Models\User;

class RegisterUserAction
{
    /**
     * @param  array{name: string, email: string, password: string, phone?: string|null, role?: string}  $data
     */
    public function execute(array $data): User
    {
        $role = isset($data['role']) ? UserRole::from($data['role']) : UserRole::Client;
        if (! in_array($role->value, UserRole::registerableValues(), true)) {
            $role = UserRole::Client;
        }

        $user = new User([
            'name' => $data['name'],
            'email' => strtolower(trim($data['email'])),
            'password' => $data['password'],
            'phone' => $data['phone'] ?? null,
        ]);

        // Role and active flag are excluded from $fillable and set explicitly here.
        $user->role = $role;
        $user->is_active = true;
        $user->save();

        return $user;
    }
}
