<?php

namespace Database\Seeders;

use App\Enums\AppointmentStatus;
use App\Enums\BusinessStatus;
use App\Enums\RescheduleStatus;
use App\Enums\UserRole;
use App\Models\Appointment;
use App\Models\AppointmentStatusHistory;
use App\Models\Business;
use App\Models\BusinessTimeOff;
use App\Models\BusinessWorkingHour;
use App\Models\Category;
use App\Models\Service;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use RuntimeException;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $runtimeEnvironment = app()->environment();
        $configuredEnvironment = config('app.env');
        if (
            ! in_array($runtimeEnvironment, ['local', 'testing'], true)
            || ! is_string($configuredEnvironment)
            || $configuredEnvironment !== $runtimeEnvironment
        ) {
            throw new RuntimeException('Demo accounts can only be seeded in local or testing environments.');
        }

        $demoPassword = config('app.demo_account_password');

        if (! is_string($demoPassword) || trim($demoPassword) === '') {
            throw new RuntimeException('Set DEMO_ACCOUNT_PASSWORD in backend/.env before running the database seeder.');
        }

        if (
            ! mb_check_encoding($demoPassword, 'UTF-8')
            || mb_strlen($demoPassword, 'UTF-8') < 12
            || $demoPassword !== trim($demoPassword)
            || preg_match('/\p{Cc}/u', $demoPassword) !== 0
        ) {
            throw new RuntimeException('DEMO_ACCOUNT_PASSWORD must be at least 12 characters and contain no surrounding whitespace or control characters.');
        }

        $this->assertExistingDemoIdentitiesAreSafe();

        $categoriesData = [
            [
                'name' => 'Hair Salons',
                'slug' => 'hair-salons',
                'description' => 'Precision haircuts, styling, coloring, and barbering.',
                'icon' => 'scissors',
                'sort_order' => 1,
            ],
            [
                'name' => 'Beauty & Spa',
                'slug' => 'beauty-spa',
                'description' => 'Facials, skincare treatments, manicures, and holistic spa rituals.',
                'icon' => 'sparkles',
                'sort_order' => 2,
            ],
            [
                'name' => 'Personal Training',
                'slug' => 'personal-training',
                'description' => 'One-on-one strength coaching, mobility, and athletic conditioning.',
                'icon' => 'dumbbell',
                'sort_order' => 3,
            ],
            [
                'name' => 'Wellness & Massage',
                'slug' => 'wellness-massage',
                'description' => 'Deep tissue therapy, sports recovery, and mindfulness sessions.',
                'icon' => 'heart-pulse',
                'sort_order' => 4,
            ],
            [
                'name' => 'Dental & Medical',
                'slug' => 'dental-medical',
                'description' => 'Preventive checkups, consultations, and specialist care.',
                'icon' => 'stethoscope',
                'sort_order' => 5,
            ],
            [
                'name' => 'Consulting',
                'slug' => 'consulting',
                'description' => 'Advisory sessions, financial planning, and career coaching.',
                'icon' => 'briefcase',
                'sort_order' => 6,
            ],
        ];

        $categories = [];
        foreach ($categoriesData as $cat) {
            $categories[$cat['slug']] = Category::firstOrCreate(
                ['slug' => $cat['slug']],
                [
                    'name' => $cat['name'],
                    'description' => $cat['description'],
                    'icon' => $cat['icon'],
                    'is_active' => true,
                    'sort_order' => $cat['sort_order'],
                ],
            );
        }

        $admin = $this->upsertUser('admin@reservly.test', 'Platform Admin', UserRole::Admin, '+1 555 000 0001', $demoPassword);
        $owner1 = $this->upsertUser('owner@reservly.test', 'Elena Vance', UserRole::BusinessOwner, '+1 555 111 2222', $demoPassword);
        $owner2 = $this->upsertUser('trainer@reservly.test', 'Devon Brooks', UserRole::BusinessOwner, '+1 555 444 5555', $demoPassword);
        $client1 = $this->upsertUser('client@reservly.test', 'Marcus Reed', UserRole::Client, '+1 555 333 4444', $demoPassword);
        $client2 = $this->upsertUser('claire@reservly.test', 'Claire Laurent', UserRole::Client, '+1 555 666 7777', $demoPassword);

        // 1. Hair Salon & Beauty Studio (Approved)
        $aura = $this->upsertBusiness([
            'slug' => 'aura-wellness-studio',
            'owner_id' => $owner1->id,
            'category_id' => $categories['beauty-spa']->id,
            'category' => $categories['beauty-spa']->name,
            'name' => 'Aura Beauty & Wellness Studio',
            'description' => 'Curated skincare facials, botanical scalp rituals, and restorative massage therapy in downtown Austin.',
            'phone' => '+1 555 212 8899',
            'email' => 'hello@aurastudio.test',
            'address' => '412 Congress Ave, Suite 200',
            'city' => 'Austin',
            'timezone' => 'America/Chicago',
            'status' => BusinessStatus::Approved,
            'auto_confirm_bookings' => false,
            'slot_interval_minutes' => 30,
            'booking_lead_time_minutes' => 60,
            'max_advance_booking_days' => 60,
        ]);

        $svcMassage = $this->upsertService($aura, 'Deep Tissue Recovery Massage', 'Targeted 60-minute therapeutic bodywork for deep muscle tension.', 60, 9500);
        $svcFacial = $this->upsertService($aura, 'Illuminating Hydra Facial', 'Botanical resurfacing and hydration treatment for radiant skin.', 45, 8500);
        $this->upsertService($aura, 'Express Scalp & Neck Ritual', 'Aromatherapy scalp massage paired with warm towel release.', 30, 5500);

        $this->seedSplitWeekHours($aura);

        // 2. Hair Salon (Approved, auto-confirm)
        $atelier = $this->upsertBusiness([
            'slug' => 'atelier-noir-salon',
            'owner_id' => $owner1->id,
            'category_id' => $categories['hair-salons']->id,
            'category' => $categories['hair-salons']->name,
            'name' => 'Atelier Noir Hair Salon',
            'description' => 'Editorial cutting, dimensional balayage, and tailored grooming in SoHo.',
            'phone' => '+1 555 839 1020',
            'email' => 'bookings@ateliernoir.test',
            'address' => '88 Mercer St',
            'city' => 'New York',
            'timezone' => 'America/New_York',
            'status' => BusinessStatus::Approved,
            'auto_confirm_bookings' => true,
            'slot_interval_minutes' => 30,
            'booking_lead_time_minutes' => 120,
            'max_advance_booking_days' => 45,
        ]);

        $svcCut = $this->upsertService($atelier, 'Signature Precision Haircut', 'Consultation, relaxing wash, tailored cut, and blowout finish.', 60, 9000);
        $this->upsertService($atelier, 'Gloss & Blowout Refresh', 'Demi-permanent shine glaze with signature round-brush styling.', 45, 7500);
        $this->upsertService($atelier, 'Beard & Taper Sculpt', 'Razor line-up, hot towel steam, and conditioning oil.', 30, 4500);

        $this->seedSplitWeekHours($atelier);

        // 3. Personal Trainer (Approved)
        $apex = $this->upsertBusiness([
            'slug' => 'apex-kinetic-coaching',
            'owner_id' => $owner2->id,
            'category_id' => $categories['personal-training']->id,
            'category' => $categories['personal-training']->name,
            'name' => 'Apex Kinetic Coaching',
            'description' => 'Private biomechanics assessment, strength programming, and athletic conditioning.',
            'phone' => '+1 555 774 3900',
            'email' => 'coach@apexkinetic.test',
            'address' => '210 W Fulton Market',
            'city' => 'Chicago',
            'timezone' => 'America/Chicago',
            'status' => BusinessStatus::Approved,
            'auto_confirm_bookings' => false,
            'slot_interval_minutes' => 30,
            'booking_lead_time_minutes' => 60,
            'max_advance_booking_days' => 30,
        ]);

        $svcPt = $this->upsertService($apex, '1-on-1 Strength & Mobility Session', 'Custom barbell, kettlebell, and mobility coaching tailored to your goals.', 60, 11000);
        $this->upsertService($apex, 'Movement Screen & Goal Blueprint', 'Comprehensive posture, range-of-motion, and training plan intake.', 45, 7500);

        $this->seedSplitWeekHours($apex);

        // 4. Pending Beauty Center (for Admin moderation demo)
        $lumiere = $this->upsertBusiness([
            'slug' => 'lumiere-skin-lounge',
            'owner_id' => $owner2->id,
            'category_id' => $categories['beauty-spa']->id,
            'category' => $categories['beauty-spa']->name,
            'name' => 'Lumiere Skin & Brow Lounge',
            'description' => 'Clinical esthetics, brow lamination, and bespoke LED light therapy.',
            'phone' => '+1 555 901 2345',
            'email' => 'care@lumierelounge.test',
            'address' => '1540 Abbot Kinney Blvd',
            'city' => 'Los Angeles',
            'timezone' => 'America/Los_Angeles',
            'status' => BusinessStatus::Pending,
            'auto_confirm_bookings' => false,
            'slot_interval_minutes' => 15,
            'booking_lead_time_minutes' => 60,
            'max_advance_booking_days' => 60,
        ]);
        $this->upsertService($lumiere, 'Custom Barrier Repair Facial', 'Gentle clinical facial focused on hydration and calm skin.', 60, 12000);
        $this->seedSplitWeekHours($lumiere);

        if ($aura->timeOffs()->count() === 0) {
            $nextMonday = CarbonImmutable::now('America/Chicago')->next(CarbonImmutable::MONDAY);
            $timeOff = new BusinessTimeOff([
                'starts_at' => $nextMonday->setTime(15, 0)->utc(),
                'ends_at' => $nextMonday->setTime(17, 0)->utc(),
                'reason' => 'Team training workshop',
            ]);
            $timeOff->business_id = $aura->id;
            $timeOff->created_by = $owner1->id;
            $timeOff->save();
        }

        if (Appointment::query()->count() === 0) {
            $nowChicago = CarbonImmutable::now('America/Chicago');
            $upcomingDay = $this->nextWeekday($nowChicago->addDays(2));
            $laterDay = $this->nextWeekday($upcomingDay->addDays(1));
            $pastDay = $this->previousWeekday($nowChicago->subDays(4));

            // Confirmed upcoming appointment with a pending reschedule request
            $appt1Start = $upcomingDay->setTime(10, 0)->utc();
            $appt1 = $this->createAppointmentRecord(
                'BK-DEMO1001',
                $aura,
                $svcMassage,
                $client1,
                $appt1Start,
                AppointmentStatus::Confirmed,
                'Focus on upper back and shoulders please.',
                'Returning VIP client.',
            );
            $requestedStart = $laterDay->setTime(14, 0)->utc();
            $appt1->reschedule_status = RescheduleStatus::Pending;
            $appt1->reschedule_requested_starts_at = $requestedStart;
            $appt1->reschedule_requested_ends_at = $requestedStart->addMinutes($svcMassage->duration_minutes);
            $appt1->reschedule_reason = 'Work meeting moved to 10 AM.';
            $appt1->reschedule_requested_at = CarbonImmutable::now('UTC')->subHours(3);
            $appt1->save();

            $this->addHistory($appt1, null, AppointmentStatus::Pending->value, $client1->id, 'Booking created by client');
            $this->addHistory($appt1, AppointmentStatus::Pending->value, AppointmentStatus::Confirmed->value, $owner1->id, 'Confirmed by business owner');
            $this->addHistory($appt1, AppointmentStatus::Confirmed->value, AppointmentStatus::Confirmed->value, $client1->id, 'Reschedule requested: Work meeting moved to 10 AM.', [
                'event' => 'reschedule_requested',
                'requested_starts_at' => $requestedStart->toIso8601String(),
                'requested_ends_at' => $appt1->reschedule_requested_ends_at->toIso8601String(),
            ]);

            // Pending upcoming appointment
            $appt2 = $this->createAppointmentRecord(
                'BK-DEMO1002',
                $aura,
                $svcFacial,
                $client2,
                $laterDay->setTime(11, 0)->utc(),
                AppointmentStatus::Pending,
                'Sensitive skin, fragrance-free products preferred.',
            );
            $this->addHistory($appt2, null, AppointmentStatus::Pending->value, $client2->id, 'Booking created by client');

            // Completed past appointment for stats
            $appt3 = $this->createAppointmentRecord(
                'BK-DEMO1003',
                $aura,
                $svcMassage,
                $client1,
                $pastDay->setTime(14, 0)->utc(),
                AppointmentStatus::Completed,
                null,
                'Completed smoothly.',
            );
            $this->addHistory($appt3, null, AppointmentStatus::Pending->value, $client1->id, 'Booking created by client');
            $this->addHistory($appt3, AppointmentStatus::Pending->value, AppointmentStatus::Confirmed->value, $owner1->id, 'Confirmed by business owner');
            $this->addHistory($appt3, AppointmentStatus::Confirmed->value, AppointmentStatus::Completed->value, $owner1->id, 'Marked as completed');

            // Auto-confirmed Atelier Noir booking
            $nyDay = $this->nextWeekday(CarbonImmutable::now('America/New_York')->addDays(3));
            $appt4 = $this->createAppointmentRecord(
                'BK-DEMO1004',
                $atelier,
                $svcCut,
                $client1,
                $nyDay->setTime(11, 0)->utc(),
                AppointmentStatus::Confirmed,
                'Looking for a clean layered trim.',
            );
            $this->addHistory($appt4, null, AppointmentStatus::Confirmed->value, $client1->id, 'Auto-confirmed upon booking');

            // Past completed PT session
            $ptPast = $this->previousWeekday(CarbonImmutable::now('America/Chicago')->subDays(2));
            $appt5 = $this->createAppointmentRecord(
                'BK-DEMO1005',
                $apex,
                $svcPt,
                $client2,
                $ptPast->setTime(9, 30)->utc(),
                AppointmentStatus::Completed,
            );
            $this->addHistory($appt5, null, AppointmentStatus::Pending->value, $client2->id, 'Booking created by client');
            $this->addHistory($appt5, AppointmentStatus::Pending->value, AppointmentStatus::Confirmed->value, $owner2->id, 'Confirmed by business owner');
            $this->addHistory($appt5, AppointmentStatus::Confirmed->value, AppointmentStatus::Completed->value, $owner2->id, 'Marked as completed');
        }
    }

    private function upsertUser(string $email, string $name, UserRole $role, string $phone, string $password): User
    {
        $user = User::withTrashed()->firstOrCreate(
            ['email' => $email],
            [
                'name' => $name,
                'password' => Hash::make($password),
                'phone' => $phone,
            ],
        );

        if ($user->wasRecentlyCreated) {
            $user->role = $role;
            $user->is_active = true;
        }
        if ($user->trashed()) {
            $user->restore();
        }
        $user->save();

        return $user;
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    private function upsertBusiness(array $attributes): Business
    {
        $slug = $attributes['slug'];
        $ownerId = $attributes['owner_id'];
        $status = $attributes['status'];
        unset($attributes['slug'], $attributes['owner_id'], $attributes['status']);

        $business = Business::withTrashed()->firstOrNew(['slug' => $slug]);
        if (! $business->exists) {
            $business->fill($attributes);
        }
        $business->owner_id = $ownerId;
        $business->status = $status;
        $business->categoryRecord()->associate($attributes['category_id']);
        $business->category = $attributes['category'];
        if ($business->trashed()) {
            $business->restore();
        }
        $business->save();

        return $business;
    }

    private function upsertService(Business $business, string $name, string $description, int $duration, int $priceCents): Service
    {
        $service = $business->services()->withTrashed()->firstOrCreate(
            ['name' => $name],
            [
                'description' => $description,
                'duration_minutes' => $duration,
                'price_cents' => $priceCents,
                'currency' => 'USD',
                'is_active' => true,
            ],
        );

        if ($service->trashed()) {
            $service->restore();
        }

        return $service;
    }

    private function assertExistingDemoIdentitiesAreSafe(): void
    {
        $demoUsers = [
            'admin@reservly.test' => UserRole::Admin,
            'owner@reservly.test' => UserRole::BusinessOwner,
            'trainer@reservly.test' => UserRole::BusinessOwner,
            'client@reservly.test' => UserRole::Client,
            'claire@reservly.test' => UserRole::Client,
        ];

        foreach ($demoUsers as $email => $role) {
            $user = User::withTrashed()->where('email', $email)->first();
            if ($user !== null && $user->role !== $role) {
                throw new RuntimeException('An existing record conflicts with a reserved demo account identity.');
            }
        }

        $demoBusinessOwners = [
            'aura-wellness-studio' => 'owner@reservly.test',
            'atelier-noir-salon' => 'owner@reservly.test',
            'apex-kinetic-coaching' => 'trainer@reservly.test',
            'lumiere-skin-lounge' => 'trainer@reservly.test',
        ];

        foreach ($demoBusinessOwners as $slug => $expectedOwnerEmail) {
            $business = Business::withTrashed()->where('slug', $slug)->first();
            if ($business === null) {
                continue;
            }

            $owner = User::withTrashed()->find($business->owner_id);
            if ($owner === null || $owner->email !== $expectedOwnerEmail) {
                throw new RuntimeException('An existing record conflicts with a reserved demo business identity.');
            }
        }
    }

    private function seedSplitWeekHours(Business $business): void
    {
        if ($business->workingHours()->count() > 0) {
            return;
        }

        // Mon-Fri with lunch break (09:00-12:30 & 13:30-18:00)
        foreach (range(1, 5) as $day) {
            BusinessWorkingHour::create([
                'business_id' => $business->id,
                'day_of_week' => $day,
                'start_time' => '09:00',
                'end_time' => '12:30',
                'is_closed' => false,
            ]);
            BusinessWorkingHour::create([
                'business_id' => $business->id,
                'day_of_week' => $day,
                'start_time' => '13:30',
                'end_time' => '18:00',
                'is_closed' => false,
            ]);
        }

        // Saturday 10:00-15:00
        BusinessWorkingHour::create([
            'business_id' => $business->id,
            'day_of_week' => 6,
            'start_time' => '10:00',
            'end_time' => '15:00',
            'is_closed' => false,
        ]);

        // Sunday closed
        BusinessWorkingHour::create([
            'business_id' => $business->id,
            'day_of_week' => 0,
            'start_time' => '00:00',
            'end_time' => '00:00',
            'is_closed' => true,
        ]);
    }

    private function createAppointmentRecord(
        string $reference,
        Business $business,
        Service $service,
        User $client,
        CarbonImmutable $startsAtUtc,
        AppointmentStatus $status,
        ?string $clientNotes = null,
        ?string $internalNotes = null,
    ): Appointment {
        $appt = new Appointment([
            'client_notes' => $clientNotes,
            'internal_notes' => $internalNotes,
        ]);
        $appt->reference_code = $reference;
        $appt->business_id = $business->id;
        $appt->service_id = $service->id;
        $appt->client_id = $client->id;
        $appt->service_name_snapshot = $service->name;
        $appt->duration_minutes_snapshot = $service->duration_minutes;
        $appt->price_cents_snapshot = $service->price_cents;
        $appt->currency_snapshot = $service->currency;
        $appt->starts_at = $startsAtUtc;
        $appt->ends_at = $startsAtUtc->addMinutes($service->duration_minutes);
        $appt->status = $status;
        $appt->confirmed_at = in_array($status, [AppointmentStatus::Confirmed, AppointmentStatus::Completed], true)
            ? CarbonImmutable::now('UTC')->subDay()
            : null;
        $appt->save();

        return $appt;
    }

    /**
     * @param  array<string, mixed>|null  $metadata
     */
    private function addHistory(
        Appointment $appointment,
        ?string $from,
        string $to,
        int $changedBy,
        string $reason,
        ?array $metadata = null,
    ): void {
        AppointmentStatusHistory::create([
            'appointment_id' => $appointment->id,
            'from_status' => $from,
            'to_status' => $to,
            'changed_by' => $changedBy,
            'reason' => $reason,
            'metadata' => $metadata,
        ]);
    }

    private function nextWeekday(CarbonImmutable $date): CarbonImmutable
    {
        $cursor = $date;
        while ($cursor->isWeekend()) {
            $cursor = $cursor->addDay();
        }

        return $cursor;
    }

    private function previousWeekday(CarbonImmutable $date): CarbonImmutable
    {
        $cursor = $date;
        while ($cursor->isWeekend()) {
            $cursor = $cursor->subDay();
        }

        return $cursor;
    }
}
