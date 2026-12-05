<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\BusinessResource;
use App\Models\Business;
use App\Models\Service;
use App\Services\AvailabilityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class PublicBusinessController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Business::query()
            ->approved()
            ->with(['services' => fn ($q) => $q->active()->orderBy('price_cents')]);

        if ($search = trim((string) $request->query('search', ''))) {
            $query->where(function ($q) use ($search): void {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%")
                    ->orWhere('category', 'like', "%{$search}%")
                    ->orWhereHas('services', function ($services) use ($search): void {
                        $services->active()
                            ->where(function ($serviceQuery) use ($search): void {
                                $serviceQuery->where('name', 'like', "%{$search}%")
                                    ->orWhere('description', 'like', "%{$search}%");
                            });
                    });
            });
        }

        if ($category = trim((string) $request->query('category', ''))) {
            $query->where('category', $category);
        }

        if ($city = trim((string) $request->query('city', ''))) {
            $query->where('city', 'like', "%{$city}%");
        }

        $businesses = $query->orderBy('name')->paginate(12);

        return BusinessResource::collection($businesses);
    }

    public function show(string $slug): BusinessResource
    {
        $business = Business::query()
            ->approved()
            ->where('slug', $slug)
            ->with([
                'services' => fn ($q) => $q->active()->orderBy('name'),
                'workingHours' => fn ($q) => $q->orderBy('day_of_week')->orderBy('start_time'),
            ])
            ->firstOrFail();

        return new BusinessResource($business);
    }

    public function availability(
        Request $request,
        string $slug,
        AvailabilityService $availabilityService,
    ): JsonResponse {
        $validated = $request->validate([
            'service_id' => ['required', 'integer'],
            'date' => ['required', 'date_format:Y-m-d'],
        ]);

        $business = Business::query()->approved()->where('slug', $slug)->firstOrFail();
        $service = Service::query()
            ->where('id', $validated['service_id'])
            ->where('business_id', $business->id)
            ->where('is_active', true)
            ->firstOrFail();

        $slots = $availabilityService->getAvailableSlots($business, $service, $validated['date']);

        return response()->json([
            'data' => [
                'date' => $validated['date'],
                'timezone' => $business->timezone,
                'duration_minutes' => $service->duration_minutes,
                'slots' => $slots,
            ],
        ]);
    }
}
