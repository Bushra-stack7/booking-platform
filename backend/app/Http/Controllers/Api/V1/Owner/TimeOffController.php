<?php

namespace App\Http\Controllers\Api\V1\Owner;

use App\Actions\Business\CreateTimeOffAction;
use App\Http\Controllers\Controller;
use App\Http\Requests\Owner\StoreTimeOffRequest;
use App\Http\Resources\TimeOffResource;
use App\Models\Business;
use App\Models\BusinessTimeOff;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response as HttpResponse;
use Symfony\Component\HttpFoundation\Response;

class TimeOffController extends Controller
{
    public function index(Request $request, Business $business): AnonymousResourceCollection
    {
        $this->authorize('manage', $business);

        $query = $business->timeOffs()->orderBy('starts_at');

        if ($from = $request->query('from')) {
            $query->where('ends_at', '>=', $from);
        }
        if ($to = $request->query('to')) {
            $query->where('starts_at', '<=', $to);
        }

        return TimeOffResource::collection($query->get());
    }

    public function store(
        StoreTimeOffRequest $request,
        Business $business,
        CreateTimeOffAction $action,
    ): JsonResponse {
        $timeOff = $action->execute($business, $request->user(), $request->validated());

        return (new TimeOffResource($timeOff))
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);
    }

    public function destroy(Business $business, BusinessTimeOff $timeOff): HttpResponse
    {
        $this->authorize('manage', $business);

        $timeOff->delete();

        return response()->noContent();
    }
}
