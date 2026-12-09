<?php

namespace Tests\Feature\Booking;

use App\Actions\Appointments\CreateAppointmentAction;
use App\Enums\AppointmentStatus;
use App\Enums\BusinessStatus;
use App\Enums\RescheduleStatus;
use App\Models\Business;
use App\Models\BusinessTimeOff;
use App\Models\BusinessWorkingHour;
use App\Models\Service;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RescheduleWorkflowTest extends TestCase
{
    use RefreshDatabase;

    private function setupBusinessWithSplitShift(): array
    {
        $owner = User::factory()->businessOwner()->create();
        $business = Business::factory()->for($owner, 'owner')->create([
            'timezone' => 'UTC',
            'status' => BusinessStatus::Approved,
            'auto_confirm_bookings' => true,
            'slot_interval_minutes' => 30,
            'booking_lead_time_minutes' => 60,
            'max_advance_booking_days' => 60,
        ]);

        $service = Service::factory()->for($business)->create([
            'duration_minutes' => 60,
            'price_cents' => 8000,
            'is_active' => true,
        ]);

        // Split shift: 09:00-12:00 and 13:00-17:00 (12:00-13:00 break)
        for ($d = 0; $d <= 6; $d++) {
            BusinessWorkingHour::factory()->for($business)->create([
                'day_of_week' => $d,
                'start_time' => '09:00',
                'end_time' => '12:00',
                'is_closed' => false,
            ]);
            BusinessWorkingHour::factory()->for($business)->create([
                'day_of_week' => $d,
                'start_time' => '13:00',
                'end_time' => '17:00',
                'is_closed' => false,
            ]);
        }

        return [$owner, $business, $service];
    }

    public function test_prevents_booking_during_lunch_break_and_past_and_client_double_booking(): void
    {
        [, $business, $service] = $this->setupBusinessWithSplitShift();
        $otherBusiness = Business::factory()->create([
            'timezone' => 'UTC',
            'status' => BusinessStatus::Approved,
            'slot_interval_minutes' => 30,
        ]);
        $otherService = Service::factory()->for($otherBusiness)->create(['duration_minutes' => 60]);
        for ($d = 0; $d <= 6; $d++) {
            BusinessWorkingHour::factory()->for($otherBusiness)->create([
                'day_of_week' => $d,
                'start_time' => '09:00',
                'end_time' => '17:00',
                'is_closed' => false,
            ]);
        }

        $client = User::factory()->create();
        $day = CarbonImmutable::now('UTC')->addDays(3);

        // Lunch break 12:00-13:00 rejected
        $this->actingAs($client)->postJson('/api/v1/appointments', [
            'business_id' => $business->id,
            'service_id' => $service->id,
            'starts_at' => $day->setTime(12, 0)->toIso8601String(),
        ])->assertUnprocessable();

        // Past booking rejected
        $this->actingAs($client)->postJson('/api/v1/appointments', [
            'business_id' => $business->id,
            'service_id' => $service->id,
            'starts_at' => CarbonImmutable::now('UTC')->subDay()->setTime(10, 0)->toIso8601String(),
        ])->assertUnprocessable();

        // Client books 10:00 at business 1 -> cannot double-book themselves at 10:30 at business 2
        $this->actingAs($client)->postJson('/api/v1/appointments', [
            'business_id' => $business->id,
            'service_id' => $service->id,
            'starts_at' => $day->setTime(10, 0)->toIso8601String(),
        ])->assertCreated();

        $this->actingAs($client)->postJson('/api/v1/appointments', [
            'business_id' => $otherBusiness->id,
            'service_id' => $otherService->id,
            'starts_at' => $day->setTime(10, 30)->toIso8601String(),
        ])->assertStatus(409);
    }

    public function test_client_reschedule_request_and_owner_approval_or_rejection(): void
    {
        [$owner, $business, $service] = $this->setupBusinessWithSplitShift();
        $client = User::factory()->create();
        $otherClient = User::factory()->create();
        $day = CarbonImmutable::now('UTC')->addDays(4);

        $appointment = app(CreateAppointmentAction::class)->execute($client, [
            'business_id' => $business->id,
            'service_id' => $service->id,
            'starts_at' => $day->setTime(10, 0)->toIso8601String(),
        ]);

        // Foreign client cannot request reschedule (IDOR)
        $this->actingAs($otherClient)
            ->postJson("/api/v1/appointments/{$appointment->id}/reschedule-request", [
                'requested_starts_at' => $day->setTime(14, 0)->toIso8601String(),
            ])->assertForbidden();

        // Cannot request during lunch break
        $this->actingAs($client)
            ->postJson("/api/v1/appointments/{$appointment->id}/reschedule-request", [
                'requested_starts_at' => $day->setTime(12, 0)->toIso8601String(),
            ])->assertUnprocessable();

        // Valid reschedule request to 14:00
        $newSlot = $day->setTime(14, 0);
        $this->actingAs($client)
            ->postJson("/api/v1/appointments/{$appointment->id}/reschedule-request", [
                'requested_starts_at' => $newSlot->toIso8601String(),
                'reason' => 'Afternoon works better',
            ])->assertOk()
            ->assertJsonPath('data.reschedule_status', RescheduleStatus::Pending->value);

        // Owner rejects first
        $this->actingAs($owner)
            ->postJson("/api/v1/owner/businesses/{$business->id}/appointments/{$appointment->id}/reschedule/reject", [
                'note' => 'Staff unavailable then',
            ])->assertOk()
            ->assertJsonPath('data.reschedule_status', RescheduleStatus::Rejected->value)
            ->assertJsonPath('data.starts_at', $day->setTime(10, 0)->toIso8601String());

        // Client requests 15:00 -> owner approves -> starts_at moves to 15:00
        $approvedSlot = $day->setTime(15, 0);
        $this->actingAs($client)
            ->postJson("/api/v1/appointments/{$appointment->id}/reschedule-request", [
                'requested_starts_at' => $approvedSlot->toIso8601String(),
                'reason' => 'Try 15:00 instead',
            ])->assertOk();

        $this->actingAs($owner)
            ->postJson("/api/v1/owner/businesses/{$business->id}/appointments/{$appointment->id}/reschedule/approve", [
                'note' => 'Confirmed for 3 PM',
            ])->assertOk()
            ->assertJsonPath('data.reschedule_status', RescheduleStatus::Approved->value)
            ->assertJsonPath('data.starts_at', $approvedSlot->toIso8601String());

        $this->assertDatabaseHas('appointments', [
            'id' => $appointment->id,
            'status' => AppointmentStatus::Confirmed->value,
            'reschedule_status' => RescheduleStatus::Approved->value,
        ]);

        // If time-off blocks requested time before approval, approval fails cleanly with 409
        $nextDaySlot = $day->addDay()->setTime(10, 0);
        $this->actingAs($client)
            ->postJson("/api/v1/appointments/{$appointment->id}/reschedule-request", [
                'requested_starts_at' => $nextDaySlot->toIso8601String(),
            ])->assertOk();

        $timeOff = new BusinessTimeOff([
            'starts_at' => $nextDaySlot,
            'ends_at' => $nextDaySlot->addHour(),
            'reason' => 'Sudden closure',
        ]);
        $timeOff->business_id = $business->id;
        $timeOff->created_by = $owner->id;
        $timeOff->save();

        $this->actingAs($owner)
            ->postJson("/api/v1/owner/businesses/{$business->id}/appointments/{$appointment->id}/reschedule/approve")
            ->assertStatus(409);
    }
}
