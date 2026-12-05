<?php

namespace App\Actions\Business;

use App\Models\Business;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

class UpsertWorkingHoursAction
{
    /**
     * @param  array<int, array{day_of_week: int, start_time: string, end_time: string, is_closed: bool}>  $hours
     */
    public function execute(Business $business, array $hours): Collection
    {
        return DB::transaction(function () use ($business, $hours): Collection {
            $business->workingHours()->delete();

            foreach ($hours as $entry) {
                $business->workingHours()->create([
                    'day_of_week' => $entry['day_of_week'],
                    'start_time' => $entry['is_closed'] ? '00:00' : $entry['start_time'],
                    'end_time' => $entry['is_closed'] ? '00:00' : $entry['end_time'],
                    'is_closed' => $entry['is_closed'],
                ]);
            }

            return $business->workingHours()
                ->orderBy('day_of_week')
                ->orderBy('start_time')
                ->get();
        });
    }
}
