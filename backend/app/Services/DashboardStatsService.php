<?php

namespace App\Services;

use App\Enums\AppointmentStatus;
use App\Enums\BusinessStatus;
use App\Models\Appointment;
use App\Models\Business;
use App\Models\User;
use Carbon\CarbonImmutable;

class DashboardStatsService
{
    /**
     * @return array<string, int>
     */
    public function getOwnerStats(Business $business): array
    {
        $nowUtc = CarbonImmutable::now('UTC');
        $monthStartUtc = $nowUtc->startOfMonth();

        $baseQuery = Appointment::query()->where('business_id', $business->id);

        return [
            'total_appointments' => (clone $baseQuery)->count(),
            'upcoming_appointments' => (clone $baseQuery)
                ->where('starts_at', '>=', $nowUtc)
                ->whereIn('status', AppointmentStatus::blockingValues())
                ->count(),
            'pending_appointments' => (clone $baseQuery)
                ->where('status', AppointmentStatus::Pending->value)
                ->count(),
            'completed_appointments' => (clone $baseQuery)
                ->where('status', AppointmentStatus::Completed->value)
                ->count(),
            'cancelled_appointments' => (clone $baseQuery)
                ->where('status', AppointmentStatus::Cancelled->value)
                ->count(),
            'no_show_appointments' => (clone $baseQuery)
                ->where('status', AppointmentStatus::NoShow->value)
                ->count(),
            'total_revenue_cents' => (int) (clone $baseQuery)
                ->where('status', AppointmentStatus::Completed->value)
                ->sum('price_cents_snapshot'),
            'monthly_revenue_cents' => (int) (clone $baseQuery)
                ->where('status', AppointmentStatus::Completed->value)
                ->where('starts_at', '>=', $monthStartUtc)
                ->sum('price_cents_snapshot'),
            'active_services_count' => $business->services()->where('is_active', true)->count(),
        ];
    }

    /**
     * @return array<string, int>
     */
    public function getAdminStats(): array
    {
        return [
            'total_users' => User::query()->count(),
            'active_users' => User::query()->where('is_active', true)->count(),
            'total_businesses' => Business::query()->count(),
            'pending_businesses' => Business::query()->where('status', BusinessStatus::Pending->value)->count(),
            'approved_businesses' => Business::query()->where('status', BusinessStatus::Approved->value)->count(),
            'suspended_businesses' => Business::query()->where('status', BusinessStatus::Suspended->value)->count(),
            'total_appointments' => Appointment::query()->count(),
            'completed_revenue_cents' => (int) Appointment::query()
                ->where('status', AppointmentStatus::Completed->value)
                ->sum('price_cents_snapshot'),
        ];
    }
}
