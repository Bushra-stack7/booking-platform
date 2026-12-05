<?php

namespace App\Actions\Business;

use App\Models\Business;
use App\Models\BusinessTimeOff;
use App\Models\User;
use Carbon\CarbonImmutable;

class CreateTimeOffAction
{
    /**
     * @param  array{starts_at: string, ends_at: string, reason?: string|null}  $data
     */
    public function execute(Business $business, User $actor, array $data): BusinessTimeOff
    {
        $timeOff = new BusinessTimeOff([
            'starts_at' => CarbonImmutable::parse($data['starts_at'])->utc(),
            'ends_at' => CarbonImmutable::parse($data['ends_at'])->utc(),
            'reason' => $data['reason'] ?? null,
        ]);

        $timeOff->business_id = $business->id;
        $timeOff->created_by = $actor->id;
        $timeOff->save();

        return $timeOff;
    }
}
