<?php

namespace App\Http\Controllers\Api\V1\Owner;

use App\Http\Controllers\Controller;
use App\Http\Requests\Owner\StoreServiceRequest;
use App\Http\Requests\Owner\UpdateServiceRequest;
use App\Http\Resources\ServiceResource;
use App\Models\Business;
use App\Models\Service;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response as HttpResponse;
use Symfony\Component\HttpFoundation\Response;

class ServiceController extends Controller
{
    public function index(Business $business): AnonymousResourceCollection
    {
        $this->authorize('manage', $business);

        $services = $business->services()->orderBy('name')->get();

        return ServiceResource::collection($services);
    }

    public function store(StoreServiceRequest $request, Business $business): JsonResponse
    {
        $validated = $request->validated();
        if (isset($validated['currency'])) {
            $validated['currency'] = strtoupper($validated['currency']);
        }

        $service = $business->services()->create($validated);

        return (new ServiceResource($service))
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);
    }

    public function update(UpdateServiceRequest $request, Business $business, Service $service): JsonResponse
    {
        $validated = $request->validated();
        if (isset($validated['currency'])) {
            $validated['currency'] = strtoupper($validated['currency']);
        }

        $service->update($validated);

        return (new ServiceResource($service->fresh()))
            ->response()
            ->setStatusCode(Response::HTTP_OK);
    }

    public function destroy(Business $business, Service $service): HttpResponse
    {
        $this->authorize('delete', $service);

        $service->delete();

        return response()->noContent();
    }
}
