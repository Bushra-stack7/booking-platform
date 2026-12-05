<?php

namespace Database\Factories;

use App\Enums\BusinessStatus;
use App\Models\Business;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Business>
 */
class BusinessFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = fake()->unique()->company();

        return [
            'owner_id' => User::factory()->businessOwner(),
            'name' => $name,
            'slug' => Str::slug($name).'-'.Str::lower(Str::random(5)),
            'description' => fake()->paragraph(),
            'category' => fake()->randomElement(['Salon & Spa', 'Dental & Medical', 'Fitness & Coaching', 'Consulting', 'Auto Care']),
            'phone' => fake()->phoneNumber(),
            'email' => fake()->companyEmail(),
            'address' => fake()->streetAddress(),
            'city' => fake()->city(),
            'timezone' => 'UTC',
            'status' => BusinessStatus::Approved,
            'auto_confirm_bookings' => false,
            'slot_interval_minutes' => 15,
            'booking_lead_time_minutes' => 60,
            'max_advance_booking_days' => 60,
        ];
    }

    public function pending(): static
    {
        return $this->state(fn () => ['status' => BusinessStatus::Pending]);
    }

    public function suspended(): static
    {
        return $this->state(fn () => ['status' => BusinessStatus::Suspended]);
    }
}
