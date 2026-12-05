<?php

namespace Database\Factories;

use App\Models\Business;
use App\Models\BusinessWorkingHour;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<BusinessWorkingHour>
 */
class BusinessWorkingHourFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'business_id' => Business::factory(),
            'day_of_week' => 1,
            'start_time' => '09:00',
            'end_time' => '17:00',
            'is_closed' => false,
        ];
    }
}
