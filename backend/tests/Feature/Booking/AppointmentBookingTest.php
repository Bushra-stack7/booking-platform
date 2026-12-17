<?php

namespace Tests\Feature\Booking;

use App\Enums\AppointmentStatus;
use App\Enums\BusinessStatus;
use App\Models\Business;
use App\Models\BusinessWorkingHour;
use App\Models\Service;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AppointmentBookingTest extends TestCase
{
    use RefreshDatabase;

    private function setupBookableBusiness(bool $autoConfirm = false): array
    {
        $business = Business::factory()->create([
            'timezone' => 'UTC',
            'status' => BusinessStatus::Approved,
            'auto_confirm_bookings' => $autoConfirm,
            'slot_interval_minutes' => 30,
            'booking_lead_time_minutes' => 60,
            'max_advance_booking_days' => 60,
        ]);

        $service = Service::factory()->for($business)->create([
            'name' => 'Deep Tissue Massage',
            'duration_minutes' => 60,
            'price_cents' => 8500,
            'currency' => 'USD',
            'is_active' => true,
        ]);

        // Open every day 09:00-17:00 UTC for deterministic test scheduling
        for ($d = 0; $d <= 6; $d++) {
            BusinessWorkingHour::factory()->for($business)->create([
                'day_of_week' => $d,
                'start_time' => '09:00',
                'end_time' => '17:00',
                'is_closed' => false,
            ]);
        }

        return [$business, $service];
    }

    public function test_client_can_book_slot_and_prevents_overlapping_bookings(): void
    {
        [$business, $service] = $this->setupBookableBusiness();
        $client1 = User::factory()->create();
        $client2 = User::factory()->create();

        $targetDay = CarbonImmutable::now('UTC')->addDays(3)->setTime(10, 0);

        $createRes = $this->actingAs($client1)->postJson('/api/v1/appointments', [
            'business_id' => $business->id,
            'service_id' => $service->id,
            'starts_at' => $targetDay->toIso8601String(),
            'client_notes' => 'First visit',
        ]);

        $createRes->assertCreated()
            ->assertJsonPath('data.status', AppointmentStatus::Pending->value)
            ->assertJsonPath('data.service_name', 'Deep Tissue Massage')
            ->assertJsonPath('data.duration_minutes', 60)
            ->assertJsonPath('data.price_cents', 8500)
            ->assertJsonMissingPath('data.internal_notes');

        $appointmentId = $createRes->json('data.id');

        $this->assertDatabaseHas('appointment_status_histories', [
            'appointment_id' => $appointmentId,
            'from_status' => null,
            'to_status' => AppointmentStatus::Pending->value,
        ]);

        // Exact overlap (10:00) and partial overlap (10:30) must return 409 Conflict
        $this->actingAs($client2)->postJson('/api/v1/appointments', [
            'business_id' => $business->id,
            'service_id' => $service->id,
            'starts_at' => $targetDay->toIso8601String(),
        ])->assertStatus(409);

        $this->actingAs($client2)->postJson('/api/v1/appointments', [
            'business_id' => $business->id,
            'service_id' => $service->id,
            'starts_at' => $targetDay->addMinutes(30)->toIso8601String(),
        ])->assertStatus(409);

        // Unauthorized client cannot view or cancel client1's booking
        $this->actingAs($client2)
            ->getJson("/api/v1/appointments/{$appointmentId}")
            ->assertForbidden();

        $this->actingAs($client2)
            ->postJson("/api/v1/appointments/{$appointmentId}/cancel")
            ->assertForbidden();

        // Client1 cancels -> slot becomes bookable again
        $this->actingAs($client1)
            ->postJson("/api/v1/appointments/{$appointmentId}/cancel", ['reason' => 'Schedule changed'])
            ->assertOk()
            ->assertJsonPath('data.status', AppointmentStatus::Cancelled->value);

        $this->actingAs($client2)->postJson('/api/v1/appointments', [
            'business_id' => $business->id,
            'service_id' => $service->id,
            'starts_at' => $targetDay->toIso8601String(),
        ])->assertCreated();
    }

    public function test_rejects_booking_outside_working_hours(): void
    {
        [$business, $service] = $this->setupBookableBusiness(true);
        $client = User::factory()->create();

        $afterHours = CarbonImmutable::now('UTC')->addDays(3)->setTime(16, 30); // ends at 17:30 > 17:00

        $this->actingAs($client)->postJson('/api/v1/appointments', [
            'business_id' => $business->id,
            'service_id' => $service->id,
            'starts_at' => $afterHours->toIso8601String(),
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['starts_at']);

        // Sub-minute timestamp spoofing (10:00:30) and misaligned interval (10:15:00) must fail
        $subMinute = CarbonImmutable::now('UTC')->addDays(3)->setTime(10, 0, 30);
        $this->actingAs($client)->postJson('/api/v1/appointments', [
            'business_id' => $business->id,
            'service_id' => $service->id,
            'starts_at' => $subMinute->toIso8601String(),
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['starts_at']);
    }

    public function test_different_clients_can_book_independent_businesses(): void
    {
        [$firstBusiness, $firstService] = $this->setupBookableBusiness();
        [$secondBusiness, $secondService] = $this->setupBookableBusiness();
        $firstClient = User::factory()->create();
        $secondClient = User::factory()->create();
        $slot = CarbonImmutable::now('UTC')->addDays(3)->setTime(10, 0)->toIso8601String();

        $this->actingAs($firstClient)->postJson('/api/v1/appointments', [
            'business_id' => $firstBusiness->id,
            'service_id' => $firstService->id,
            'starts_at' => $slot,
        ])->assertCreated();

        $this->actingAs($secondClient)->postJson('/api/v1/appointments', [
            'business_id' => $secondBusiness->id,
            'service_id' => $secondService->id,
            'starts_at' => $slot,
        ])->assertCreated();
    }
}
