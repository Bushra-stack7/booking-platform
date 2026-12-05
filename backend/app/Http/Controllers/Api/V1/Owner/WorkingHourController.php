<?php

namespace App\Http\Controllers\Api\V1\Owner;

use App\Actions\Business\UpsertWorkingHoursAction;
use App\Http\Controllers\Controller;
use App\Http\Requests\Owner\UpsertWorkingHoursRequest;
use App\Http\Resources\WorkingHourResource;
use App\Models\Business;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class WorkingHourController extends Controller
{
    public function index(Business $business): AnonymousResourceCollection
    {
        $this->authorize('manage', $business);

        $hours = $business->workingHours()
            ->orderBy('day_of_week')
            ->orderBy('start_time')
            ->get();

        return WorkingHourResource::collection($hours);
    }

    public function upsert(
        UpsertWorkingHoursRequest $request,
        Business $business,
        UpsertWorkingHoursAction $action,
    ): AnonymousResourceCollection {
        $hours = $action->execute($business, $request->validated('hours'));

        return WorkingHourResource::collection($hours);
    }
}
