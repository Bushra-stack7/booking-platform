<?php

namespace Tests\Unit;

use App\Enums\AppointmentStatus;
use App\Enums\BusinessStatus;
use App\Models\Appointment;
use App\Models\Business;
use App\Models\BusinessTimeOff;
use App\Models\BusinessWorkingHour;
use App\Models\Service;
use App\Models\User;
use App\Services\AvailabilityService;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AvailabilityServiceTest extends TestCase
{
    use RefreshDatabase;

    public function test_computes_slots_across_split_shifts_timeoffs_and_existing_bookings(): void
    {
        $business = Business::factory()->create([
            'timezone' => 'America/New_York', // UTC-5 in December
            'status' => BusinessStatus::Approved,
            'slot_interval_minutes' => 30,
            'booking_lead_time_minutes' => 60,
            'max_advance_booking_days' => 30,
        ]);

        $service = Service::factory()->for($business)->create([
            'duration_minutes' => 60,
            'is_active' => true,
        ]);

        // Monday (day 1): 09:00-11:00 and 13:00-15:00 local
        BusinessWorkingHour::factory()->for($business)->create([
            'day_of_week' => 1,
            'start_time' => '09:00',
            'end_time' => '11:00',
            'is_closed' => false,
        ]);
        BusinessWorkingHour::factory()->for($business)->create([
            'day_of_week' => 1,
            'start_time' => '13:00',
            'end_time' => '15:00',
            'is_closed' => false,
        ]);

        $now = CarbonImmutable::parse('2026-12-07 12:00:00', 'UTC'); // 07:00 EST on Monday

        // Time-off blocking 13:30-14:00 EST -> blocks 13:00-14:00 and 13:30-14:30 slots
        $timeOff = new BusinessTimeOff([
            'starts_at' => CarbonImmutable::parse('2026-12-07 13:30:00', 'America/New_York')->utc(),
            'ends_at' => CarbonImmutable::parse('2026-12-07 14:00:00', 'America/New_York')->utc(),
            'reason' => 'Staff meeting',
        ]);
        $timeOff->business_id = $business->id;
        $timeOff->created_by = $business->owner_id;
        $timeOff->save();

        // Confirmed booking 09:30-10:30 EST -> blocks 09:00-10:00, 09:30-10:30, 10:00-11:00
        $client = User::factory()->create();
        $appt = new Appointment();
        $appt->reference_code = 'BK-TEST0001';
        $appt->business_id = $business->id;
        $appt->service_id = $service->id;
        $appt->client_id = $client->id;
        $appt->service_name_snapshot = $service->name;
        $appt->duration_minutes_snapshot = 60;
        $appt->price_cents_snapshot = 5000;
        $appt->currency_snapshot = 'USD';
        $appt->starts_at = CarbonImmutable::parse('2026-12-07 09:30:00', 'America/New_York')->utc();
        $appt->ends_at = CarbonImmutable::parse('2026-12-07 10:30:00', 'America/New_York')->utc();
        $appt->status = AppointmentStatus::Confirmed;
        $appt->save();

        // Cancelled booking 14:00-15:00 EST -> should NOT block 14:00-15:00
        $cancelled = $appt->replicate(['reference_code']);
        $cancelled->reference_code = 'BK-TEST0002';
        $cancelled->starts_at = CarbonImmutable::parse('2026-12-07 14:00:00', 'America/New_York')->utc();
        $cancelled->ends_at = CarbonImmutable::parse('2026-12-07 15:00:00', 'America/New_York')->utc();
        $cancelled->status = AppointmentStatus::Cancelled;
        $cancelled->save();

        $availability = app(AvailabilityService::class);
        $slots = $availability->getAvailableSlots($business, $service, '2026-12-07', $now);

        $localStarts = array_column($slots, 'local_start');
        $this->assertSame(['14:00'], $localStarts);
    }
}
