<?php

namespace App\Enums;

enum UserRole: string
{
    case Client = 'client';
    case BusinessOwner = 'business_owner';
    case Admin = 'admin';

    /**
     * Roles permitted during self-service public registration.
     *
     * @return array<int, string>
     */
    public static function registerableValues(): array
    {
        return [
            self::Client->value,
            self::BusinessOwner->value,
        ];
    }
}
