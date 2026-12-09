<?php

namespace App\Services;

use App\Enums\AppointmentStatus;
use App\Enums\BusinessStatus;
use App\Enums\RescheduleStatus;
use App\Models\Appointment;
use App\Models\Business;
use App\Models\Category;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

class DashboardStatsService
{
    /**
     * @return array<string, mixed>
     */
    public function getOwnerStats(Business $business): array
    {
        $nowUtc = CarbonImmutable::now('UTC');
        $monthStartUtc = $nowUtc->startOfMonth();

        $baseQuery = Appointment::query()->where('business_id', $business->id);

        $topServices = Appointment::query()
            ->where('business_id', $business->id)
            ->select([
                'service_id',
                'service_name_snapshot as name',
                DB::raw('COUNT(*) as bookings_count'),
                DB::raw("SUM(CASE WHEN status = 'completed' THEN price_cents_snapshot ELSE 0 END) as revenue_cents"),
            ])
            ->groupBy('service_id', 'service_name_snapshot')
            ->orderByDesc('bookings_count')
            ->limit(5)
            ->get()
            ->map(fn ($row) => [
                'service_id' => (int) $row->service_id,
                'name' => (string) $row->name,
                'bookings_count' => (int) $row->bookings_count,
                'revenue_cents' => (int) $row->revenue_cents,
            ])
            ->values()
            ->all();

        return [
            'total_appointments' => (clone $baseQuery)->count(),
            'upcoming_appointments' => (clone $baseQuery)
                ->where('starts_at', '>=', $nowUtc)
                ->whereIn('status', AppointmentStatus::blockingValues())
                ->count(),
            'pending_appointments' => (clone $baseQuery)
                ->where('status', AppointmentStatus::Pending->value)
                ->count(),
            'confirmed_appointments' => (clone $baseQuery)
                ->where('status', AppointmentStatus::Confirmed->value)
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
            'pending_reschedules' => (clone $baseQuery)
                ->whereIn('status', AppointmentStatus::blockingValues())
                ->where('reschedule_status', RescheduleStatus::Pending->value)
                ->count(),
            'monthly_appointments' => (clone $baseQuery)
                ->where('starts_at', '>=', $monthStartUtc)
                ->count(),
            'total_revenue_cents' => (int) (clone $baseQuery)
                ->where('status', AppointmentStatus::Completed->value)
                ->sum('price_cents_snapshot'),
            'monthly_revenue_cents' => (int) (clone $baseQuery)
                ->where('status', AppointmentStatus::Completed->value)
                ->where('starts_at', '>=', $monthStartUtc)
                ->sum('price_cents_snapshot'),
            'active_services_count' => $business->services()->where('is_active', true)->count(),
            'top_services' => $topServices,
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
            'rejected_businesses' => Business::query()->where('status', BusinessStatus::Rejected->value)->count(),
            'suspended_businesses' => Business::query()->where('status', BusinessStatus::Suspended->value)->count(),
            'total_appointments' => Appointment::query()->count(),
            'pending_appointments' => Appointment::query()->where('status', AppointmentStatus::Pending->value)->count(),
            'confirmed_appointments' => Appointment::query()->where('status', AppointmentStatus::Confirmed->value)->count(),
            'completed_appointments' => Appointment::query()->where('status', AppointmentStatus::Completed->value)->count(),
            'cancelled_appointments' => Appointment::query()->where('status', AppointmentStatus::Cancelled->value)->count(),
            'total_categories' => Category::query()->count(),
            'active_categories' => Category::query()->where('is_active', true)->count(),
            'completed_revenue_cents' => (int) Appointment::query()
                ->where('status', AppointmentStatus::Completed->value)
                ->sum('price_cents_snapshot'),
        ];
    }
}
