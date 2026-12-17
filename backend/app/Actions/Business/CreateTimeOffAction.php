<?php

namespace App\Actions\Business;

use App\Enums\AppointmentStatus;
use App\Exceptions\SlotUnavailableException;
use App\Models\Business;
use App\Models\BusinessTimeOff;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

class CreateTimeOffAction
{
    /**
     * @param  array{starts_at: string, ends_at: string, reason?: string|null}  $data
     */
    public function execute(Business $business, User $actor, array $data): BusinessTimeOff
    {
        $startsAtUtc = CarbonImmutable::parse($data['starts_at'])->utc();
        $endsAtUtc = CarbonImmutable::parse($data['ends_at'])->utc();

        return DB::transaction(function () use ($business, $actor, $data, $startsAtUtc, $endsAtUtc): BusinessTimeOff {
            $lockedBusiness = Business::query()->whereKey($business->id)->lockForUpdate()->firstOrFail();

            $hasAppointmentOverlap = $lockedBusiness->appointments()
                ->whereIn('status', AppointmentStatus::blockingValues())
                ->where('starts_at', '<', $endsAtUtc)
                ->where('ends_at', '>', $startsAtUtc)
                ->exists();

            if ($hasAppointmentOverlap) {
                throw new SlotUnavailableException(
                    'Time off cannot overlap a pending or confirmed appointment.',
                    'starts_at',
                );
            }

            $timeOff = new BusinessTimeOff([
                'starts_at' => $startsAtUtc,
                'ends_at' => $endsAtUtc,
                'reason' => $data['reason'] ?? null,
            ]);

            $timeOff->business_id = $lockedBusiness->id;
            $timeOff->created_by = $actor->id;
            $timeOff->save();

            return $timeOff;
        }, 3);
    }
}
