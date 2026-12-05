<?php

namespace App\Http\Controllers\Api\V1\Owner;

use App\Enums\BusinessStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Owner\StoreBusinessRequest;
use App\Http\Requests\Owner\UpdateBusinessRequest;
use App\Http\Resources\BusinessResource;
use App\Models\Business;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

class BusinessController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $businesses = $request->user()
            ->businesses()
            ->withCount(['services', 'appointments'])
            ->latest()
            ->get();

        return BusinessResource::collection($businesses);
    }

    public function store(StoreBusinessRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $baseSlug = Str::slug($validated['name']);
        $slug = $baseSlug !== '' ? $baseSlug : 'business';
        if (Business::withTrashed()->where('slug', $slug)->exists()) {
            $slug .= '-'.Str::lower(Str::random(5));
        }

        $business = new Business([
            ...$validated,
            'slug' => $slug,
        ]);

        // Ownership and initial moderation status are set explicitly.
        $business->owner_id = $request->user()->id;
        $business->status = BusinessStatus::Pending;
        $business->save();

        return (new BusinessResource($business))
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);
    }

    public function show(Request $request, Business $business): JsonResponse
    {
        $this->authorize('manage', $business);

        $business->load([
            'services' => fn ($q) => $q->orderBy('name'),
            'workingHours' => fn ($q) => $q->orderBy('day_of_week')->orderBy('start_time'),
        ]);

        return (new BusinessResource($business))
            ->response()
            ->setStatusCode(Response::HTTP_OK);
    }

    public function update(UpdateBusinessRequest $request, Business $business): JsonResponse
    {
        $business->update($request->validated());

        return (new BusinessResource($business->fresh()))
            ->response()
            ->setStatusCode(Response::HTTP_OK);
    }
}
