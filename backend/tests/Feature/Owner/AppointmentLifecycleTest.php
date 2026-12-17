<?php

namespace Tests\Feature\Owner;

use App\Actions\Appointments\CreateAppointmentAction;
use App\Enums\AppointmentStatus;
use App\Enums\BusinessStatus;
use App\Models\Business;
use App\Models\BusinessWorkingHour;
use App\Models\Service;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AppointmentLifecycleTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_can_confirm_complete_update_notes_and_audit_history(): void
    {
        $owner = User::factory()->businessOwner()->create();
        $otherOwner = User::factory()->businessOwner()->create();
        $client = User::factory()->create();

        $business = Business::factory()->for($owner, 'owner')->create([
            'timezone' => 'UTC',
            'status' => BusinessStatus::Approved,
            'auto_confirm_bookings' => false,
            'slot_interval_minutes' => 30,
        ]);
        $service = Service::factory()->for($business)->create(['duration_minutes' => 30]);

        for ($d = 0; $d <= 6; $d++) {
            BusinessWorkingHour::factory()->for($business)->create([
                'day_of_week' => $d,
                'start_time' => '09:00',
                'end_time' => '17:00',
                'is_closed' => false,
            ]);
        }

        $slot = CarbonImmutable::now('UTC')->addDays(2)->setTime(11, 0);
        $appointment = app(CreateAppointmentAction::class)->execute($client, [
            'business_id' => $business->id,
            'service_id' => $service->id,
            'starts_at' => $slot->toIso8601String(),
        ]);

        // Foreign owner is blocked
        $this->actingAs($otherOwner)
            ->postJson("/api/v1/owner/businesses/{$business->id}/appointments/{$appointment->id}/confirm")
            ->assertForbidden();

        // Cannot complete while still pending
        $this->actingAs($owner)
            ->postJson("/api/v1/owner/businesses/{$business->id}/appointments/{$appointment->id}/complete")
            ->assertStatus(409);

        // Confirm -> Complete -> Verify 3 audit rows (created, confirmed, completed)
        $this->actingAs($owner)
            ->postJson("/api/v1/owner/businesses/{$business->id}/appointments/{$appointment->id}/confirm")
            ->assertOk()
            ->assertJsonPath('data.status', AppointmentStatus::Confirmed->value);

        $this->actingAs($owner)
            ->patchJson("/api/v1/owner/businesses/{$business->id}/appointments/{$appointment->id}/notes", [
                'internal_notes' => 'VIP client preference noted',
            ])
            ->assertOk()
            ->assertJsonPath('data.internal_notes', 'VIP client preference noted');

        $originalHistoryCount = $appointment->statusHistories()->count();

        $this->actingAs($owner)
            ->postJson("/api/v1/owner/businesses/{$business->id}/appointments/{$appointment->id}/complete")
            ->assertStatus(409)
            ->assertJsonPath(
                'message',
                'Appointments can only be marked completed or no-show after their scheduled end time.',
            );

        $this->actingAs($owner)
            ->postJson("/api/v1/owner/businesses/{$business->id}/appointments/{$appointment->id}/no-show")
            ->assertStatus(409)
            ->assertJsonPath(
                'message',
                'Appointments can only be marked completed or no-show after their scheduled end time.',
            );

        $this->assertSame(AppointmentStatus::Confirmed, $appointment->fresh()->status);
        $this->assertSame($originalHistoryCount, $appointment->statusHistories()->count());

        $this->travelTo($appointment->ends_at);
        $this->actingAs($owner)
            ->postJson("/api/v1/owner/businesses/{$business->id}/appointments/{$appointment->id}/complete")
            ->assertStatus(409);

        $secondAppointment = app(CreateAppointmentAction::class)->execute($client, [
            'business_id' => $business->id,
            'service_id' => $service->id,
            'starts_at' => $slot->addHours(2)->toIso8601String(),
        ]);
        $this->actingAs($owner)
            ->postJson("/api/v1/owner/businesses/{$business->id}/appointments/{$secondAppointment->id}/confirm")
            ->assertOk()
            ->assertJsonPath('data.status', AppointmentStatus::Confirmed->value);

        $this->travelTo($secondAppointment->ends_at->addMinute());

        $this->actingAs($owner)
            ->postJson("/api/v1/owner/businesses/{$business->id}/appointments/{$appointment->id}/complete")
            ->assertOk()
            ->assertJsonPath('data.status', AppointmentStatus::Completed->value)
            ->assertJsonCount(3, 'data.status_histories');

        $this->actingAs($owner)
            ->postJson("/api/v1/owner/businesses/{$business->id}/appointments/{$secondAppointment->id}/no-show")
            ->assertOk()
            ->assertJsonPath('data.status', AppointmentStatus::NoShow->value);

        // Terminal state rejects subsequent cancellation
        $this->actingAs($owner)
            ->postJson("/api/v1/owner/businesses/{$business->id}/appointments/{$appointment->id}/cancel")
            ->assertStatus(409);
    }
}
