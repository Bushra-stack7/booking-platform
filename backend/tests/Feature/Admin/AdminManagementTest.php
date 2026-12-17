<?php

namespace Tests\Feature\Admin;

use App\Enums\AppointmentStatus;
use App\Enums\BusinessStatus;
use App\Models\Appointment;
use App\Models\Business;
use App\Models\Service;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_non_admin_cannot_access_admin_endpoints(): void
    {
        $client = User::factory()->create();
        $owner = User::factory()->businessOwner()->create();

        $this->actingAs($client)->getJson('/api/v1/admin/dashboard')->assertForbidden();
        $this->actingAs($owner)->getJson('/api/v1/admin/businesses')->assertForbidden();
        $this->actingAs($client)->getJson('/api/v1/admin/appointments')->assertForbidden();
    }

    public function test_admin_can_cancel_an_active_appointment_and_audit_the_action(): void
    {
        $admin = User::factory()->admin()->create();
        $owner = User::factory()->businessOwner()->create();
        $client = User::factory()->create();
        $business = Business::factory()->for($owner, 'owner')->create();
        $service = Service::factory()->for($business)->create();
        $startsAt = CarbonImmutable::now('UTC')->addDays(2);

        $appointment = new Appointment;
        $appointment->reference_code = 'BK-ADMCAN001';
        $appointment->business_id = $business->id;
        $appointment->service_id = $service->id;
        $appointment->client_id = $client->id;
        $appointment->service_name_snapshot = $service->name;
        $appointment->duration_minutes_snapshot = $service->duration_minutes;
        $appointment->price_cents_snapshot = $service->price_cents;
        $appointment->currency_snapshot = 'USD';
        $appointment->starts_at = $startsAt;
        $appointment->ends_at = $startsAt->addMinutes($service->duration_minutes);
        $appointment->status = AppointmentStatus::Pending;
        $appointment->save();

        $this->actingAs($admin)
            ->postJson("/api/v1/admin/appointments/{$appointment->id}/cancel", [
                'reason' => 'Duplicate reservation',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', AppointmentStatus::Cancelled->value)
            ->assertJsonPath('data.cancellation_reason', 'Duplicate reservation');

        $this->assertDatabaseHas('appointments', [
            'id' => $appointment->id,
            'status' => AppointmentStatus::Cancelled->value,
            'cancelled_by' => $admin->id,
            'cancellation_reason' => 'Duplicate reservation',
        ]);
        $this->assertDatabaseHas('appointment_status_histories', [
            'appointment_id' => $appointment->id,
            'from_status' => AppointmentStatus::Pending->value,
            'to_status' => AppointmentStatus::Cancelled->value,
            'changed_by' => $admin->id,
            'reason' => 'Duplicate reservation',
        ]);
    }

    public function test_admin_can_moderate_businesses_users_and_view_stats(): void
    {
        $admin = User::factory()->admin()->create();
        $owner = User::factory()->businessOwner()->create();
        $client = User::factory()->create();

        $business = Business::factory()->for($owner, 'owner')->pending()->create();
        $service = Service::factory()->for($business)->create(['price_cents' => 4500]);

        $appt = new Appointment;
        $appt->reference_code = 'BK-ADMIN001';
        $appt->business_id = $business->id;
        $appt->service_id = $service->id;
        $appt->client_id = $client->id;
        $appt->service_name_snapshot = $service->name;
        $appt->duration_minutes_snapshot = 30;
        $appt->price_cents_snapshot = 4500;
        $appt->currency_snapshot = 'USD';
        $appt->starts_at = CarbonImmutable::now('UTC')->subDay();
        $appt->ends_at = CarbonImmutable::now('UTC')->subDay()->addMinutes(30);
        $appt->status = AppointmentStatus::Completed;
        $appt->save();

        // Approve business
        $this->actingAs($admin)
            ->patchJson("/api/v1/admin/businesses/{$business->id}/status", [
                'status' => BusinessStatus::Approved->value,
            ])
            ->assertOk()
            ->assertJsonPath('data.status', BusinessStatus::Approved->value);

        // Cannot deactivate own admin account
        $this->actingAs($admin)
            ->patchJson("/api/v1/admin/users/{$admin->id}/status", ['is_active' => false])
            ->assertUnprocessable();

        // Can deactivate client
        $this->actingAs($admin)
            ->patchJson("/api/v1/admin/users/{$client->id}/status", ['is_active' => false])
            ->assertOk()
            ->assertJsonPath('data.is_active', false);

        // Admin dashboard stats
        $this->actingAs($admin)
            ->getJson('/api/v1/admin/dashboard')
            ->assertOk()
            ->assertJsonPath('data.approved_businesses', 1)
            ->assertJsonPath('data.completed_revenue_cents', 4500);

        // Owner dashboard stats
        $this->actingAs($owner)
            ->getJson("/api/v1/owner/businesses/{$business->id}/dashboard")
            ->assertOk()
            ->assertJsonPath('data.completed_appointments', 1)
            ->assertJsonPath('data.total_revenue_cents', 4500);

        $this->actingAs($admin)
            ->getJson('/api/v1/admin/appointments?status=completed')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.reference_code', 'BK-ADMIN001')
            ->assertJsonPath('meta.total', 1);
    }
}
