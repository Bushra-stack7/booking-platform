<?php

namespace Database\Seeders;

use App\Enums\AppointmentStatus;
use App\Enums\BusinessStatus;
use App\Enums\UserRole;
use App\Models\Appointment;
use App\Models\AppointmentStatusHistory;
use App\Models\Business;
use App\Models\BusinessWorkingHour;
use App\Models\Service;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::firstOrCreate(
            ['email' => 'admin@reservly.test'],
            [
                'name' => 'Platform Admin',
                'password' => Hash::make('Password123'),
                'phone' => '+1 555 000 0001',
            ],
        );
        $admin->role = UserRole::Admin;
        $admin->is_active = true;
        $admin->save();

        $owner = User::firstOrCreate(
            ['email' => 'owner@reservly.test'],
            [
                'name' => 'Elena Vance',
                'password' => Hash::make('Password123'),
                'phone' => '+1 555 111 2222',
            ],
        );
        $owner->role = UserRole::BusinessOwner;
        $owner->is_active = true;
        $owner->save();

        $client = User::firstOrCreate(
            ['email' => 'client@reservly.test'],
            [
                'name' => 'Marcus Reed',
                'password' => Hash::make('Password123'),
                'phone' => '+1 555 333 4444',
            ],
        );
        $client->role = UserRole::Client;
        $client->is_active = true;
        $client->save();

        $business = Business::firstOrCreate(
            ['slug' => 'aura-wellness-studio'],
            [
                'owner_id' => $owner->id,
                'name' => 'Aura Wellness Studio',
                'description' => 'Modern massage therapy, facials, and holistic recovery in downtown Austin.',
                'category' => 'Salon & Spa',
                'phone' => '+1 555 212 8899',
                'email' => 'hello@aurastudio.test',
                'address' => '412 Congress Ave',
                'city' => 'Austin',
                'timezone' => 'America/Chicago',
                'status' => BusinessStatus::Approved,
                'auto_confirm_bookings' => false,
                'slot_interval_minutes' => 30,
                'booking_lead_time_minutes' => 60,
                'max_advance_booking_days' => 60,
            ],
        );
        $business->owner_id = $owner->id;
        $business->status = BusinessStatus::Approved;
        $business->save();

        $svc1 = Service::firstOrCreate(
            ['business_id' => $business->id, 'name' => 'Deep Tissue Massage (60m)'],
            [
                'description' => 'Targeted therapeutic bodywork for muscle recovery.',
                'duration_minutes' => 60,
                'price_cents' => 9500,
                'currency' => 'USD',
                'is_active' => true,
            ],
        );

        Service::firstOrCreate(
            ['business_id' => $business->id, 'name' => 'Express Glow Facial (30m)'],
            [
                'description' => 'Refreshing hydration treatment.',
                'duration_minutes' => 30,
                'price_cents' => 5500,
                'currency' => 'USD',
                'is_active' => true,
            ],
        );

        if ($business->workingHours()->count() === 0) {
            foreach (range(1, 5) as $day) {
                BusinessWorkingHour::create([
                    'business_id' => $business->id,
                    'day_of_week' => $day,
                    'start_time' => '09:00',
                    'end_time' => '17:00',
                    'is_closed' => false,
                ]);
            }
            foreach ([0, 6] as $day) {
                BusinessWorkingHour::create([
                    'business_id' => $business->id,
                    'day_of_week' => $day,
                    'start_time' => '00:00',
                    'end_time' => '00:00',
                    'is_closed' => true,
                ]);
            }
        }

        if ($business->appointments()->count() === 0) {
            $start = CarbonImmutable::now('America/Chicago')->addDays(2)->setTime(10, 0)->utc();
            $appt = new Appointment(['client_notes' => 'Focus on shoulders please.']);
            $appt->reference_code = 'BK-DEMO1001';
            $appt->business_id = $business->id;
            $appt->service_id = $svc1->id;
            $appt->client_id = $client->id;
            $appt->service_name_snapshot = $svc1->name;
            $appt->duration_minutes_snapshot = $svc1->duration_minutes;
            $appt->price_cents_snapshot = $svc1->price_cents;
            $appt->currency_snapshot = $svc1->currency;
            $appt->starts_at = $start;
            $appt->ends_at = $start->addMinutes($svc1->duration_minutes);
            $appt->status = AppointmentStatus::Confirmed;
            $appt->confirmed_at = now();
            $appt->save();

            AppointmentStatusHistory::create([
                'appointment_id' => $appt->id,
                'from_status' => null,
                'to_status' => AppointmentStatus::Pending->value,
                'changed_by' => $client->id,
                'reason' => 'Booking created by client',
            ]);
            AppointmentStatusHistory::create([
                'appointment_id' => $appt->id,
                'from_status' => AppointmentStatus::Pending->value,
                'to_status' => AppointmentStatus::Confirmed->value,
                'changed_by' => $owner->id,
                'reason' => 'Confirmed by business owner',
            ]);
        }
    }
}
