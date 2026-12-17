<?php

namespace Tests\Feature\Owner;

use App\Actions\Appointments\CreateAppointmentAction;
use App\Enums\AppointmentStatus;
use App\Enums\BusinessStatus;
use App\Models\Business;
use App\Models\BusinessTimeOff;
use App\Models\BusinessWorkingHour;
use App\Models\Service;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TimeOffConflictTest extends TestCase
{
    use RefreshDatabase;

    private function createAppointment(bool $autoConfirm = true): array
    {
        $owner = User::factory()->businessOwner()->create();
        $business = Business::factory()->for($owner, 'owner')->create([
            'timezone' => 'UTC',
            'status' => BusinessStatus::Approved,
            'auto_confirm_bookings' => $autoConfirm,
            'slot_interval_minutes' => 30,
            'booking_lead_time_minutes' => 60,
            'max_advance_booking_days' => 60,
        ]);
        $service = Service::factory()->for($business)->create([
            'duration_minutes' => 60,
            'is_active' => true,
        ]);

        for ($day = 0; $day <= 6; $day++) {
            BusinessWorkingHour::factory()->for($business)->create([
                'day_of_week' => $day,
                'start_time' => '09:00',
                'end_time' => '17:00',
                'is_closed' => false,
            ]);
        }

        $client = User::factory()->create();
        $startsAt = CarbonImmutable::now('UTC')->addDays(4)->startOfDay()->setTime(10, 0);
        $appointment = app(CreateAppointmentAction::class)->execute($client, [
            'business_id' => $business->id,
            'service_id' => $service->id,
            'starts_at' => $startsAt->toIso8601String(),
        ]);

        return [$owner, $business, $appointment, $startsAt];
    }

    public function test_rejects_time_off_overlapping_confirmed_appointment_without_changing_it(): void
    {
        [$owner, $business, $appointment, $startsAt] = $this->createAppointment();
        $originalEndsAt = $appointment->ends_at->toIso8601String();
        $originalHistoryCount = $appointment->statusHistories()->count();

        $this->actingAs($owner)
            ->postJson("/api/v1/owner/businesses/{$business->id}/time-offs", [
                'starts_at' => $startsAt->addMinutes(30)->toIso8601String(),
                'ends_at' => $startsAt->addHours(2)->toIso8601String(),
                'reason' => 'Staff meeting',
            ])
            ->assertStatus(409)
            ->assertJsonPath('message', 'Time off cannot overlap a pending or confirmed appointment.')
            ->assertJsonValidationErrors(['starts_at']);

        $appointment->refresh();
        $this->assertSame(AppointmentStatus::Confirmed, $appointment->status);
        $this->assertSame($startsAt->toIso8601String(), $appointment->starts_at->toIso8601String());
        $this->assertSame($originalEndsAt, $appointment->ends_at->toIso8601String());
        $this->assertSame($originalHistoryCount, $appointment->statusHistories()->count());
        $this->assertSame(0, BusinessTimeOff::query()->where('business_id', $business->id)->count());
    }

    public function test_rejects_time_off_overlapping_pending_appointment(): void
    {
        [$owner, $business, $appointment, $startsAt] = $this->createAppointment(false);

        $this->assertSame(AppointmentStatus::Pending, $appointment->status);

        $this->actingAs($owner)
            ->postJson("/api/v1/owner/businesses/{$business->id}/time-offs", [
                'starts_at' => $startsAt->toIso8601String(),
                'ends_at' => $startsAt->addHour()->toIso8601String(),
            ])
            ->assertStatus(409)
            ->assertJsonPath('message', 'Time off cannot overlap a pending or confirmed appointment.');

        $this->assertSame(AppointmentStatus::Pending, $appointment->fresh()->status);
        $this->assertSame(0, BusinessTimeOff::query()->where('business_id', $business->id)->count());
    }

    public function test_allows_time_off_that_does_not_overlap_an_appointment(): void
    {
        [$owner, $business, , $startsAt] = $this->createAppointment();

        $this->actingAs($owner)
            ->postJson("/api/v1/owner/businesses/{$business->id}/time-offs", [
                'starts_at' => $startsAt->addHours(2)->toIso8601String(),
                'ends_at' => $startsAt->addHours(3)->toIso8601String(),
            ])
            ->assertCreated();

        $this->assertSame(1, BusinessTimeOff::query()->where('business_id', $business->id)->count());
    }

    public function test_allows_time_off_touching_appointment_boundaries(): void
    {
        [$owner, $business, , $startsAt] = $this->createAppointment();

        $this->actingAs($owner)
            ->postJson("/api/v1/owner/businesses/{$business->id}/time-offs", [
                'starts_at' => $startsAt->subHour()->toIso8601String(),
                'ends_at' => $startsAt->toIso8601String(),
            ])
            ->assertCreated();

        $this->actingAs($owner)
            ->postJson("/api/v1/owner/businesses/{$business->id}/time-offs", [
                'starts_at' => $startsAt->addHour()->toIso8601String(),
                'ends_at' => $startsAt->addHours(2)->toIso8601String(),
            ])
            ->assertCreated();

        $this->assertSame(2, BusinessTimeOff::query()->where('business_id', $business->id)->count());
    }
}
