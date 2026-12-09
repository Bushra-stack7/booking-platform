<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\BusinessStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\BusinessResource;
use App\Http\Resources\CategoryResource;
use App\Models\Appointment;
use App\Models\Business;
use App\Models\Category;
use App\Models\Service;
use App\Services\AvailabilityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class PublicBusinessController extends Controller
{
    public function categories(): AnonymousResourceCollection
    {
        $categories = Category::query()
            ->active()
            ->withCount([
                'businesses' => fn ($q) => $q->where('status', BusinessStatus::Approved->value),
            ])
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();

        return CategoryResource::collection($categories);
    }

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
            $query->where(function ($q) use ($category): void {
                $q->where('category', $category)
                    ->orWhereHas('categoryRecord', fn ($cq) => $cq->where('slug', $category)->orWhere('name', $category));
            });
        }

        if ($city = trim((string) $request->query('city', ''))) {
            $query->where('city', 'like', "%{$city}%");
        }

        $sort = (string) $request->query('sort', 'name');
        if ($sort === 'newest') {
            $query->latest();
        } else {
            $query->orderBy('name');
        }

        $businesses = $query->paginate(12);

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
            'exclude_appointment_id' => ['sometimes', 'nullable', 'integer'],
        ]);

        $business = Business::query()->approved()->where('slug', $slug)->firstOrFail();
        $service = Service::query()
            ->where('id', $validated['service_id'])
            ->where('business_id', $business->id)
            ->where('is_active', true)
            ->firstOrFail();

        $excludeAppointmentId = null;
        if (! empty($validated['exclude_appointment_id']) && $request->user() !== null) {
            $candidate = Appointment::query()
                ->where('id', (int) $validated['exclude_appointment_id'])
                ->where('business_id', $business->id)
                ->where('client_id', $request->user()->id)
                ->first();

            if ($candidate !== null) {
                $excludeAppointmentId = $candidate->id;
            }
        }

        $slots = $availabilityService->getAvailableSlots(
            $business,
            $service,
            $validated['date'],
            null,
            $excludeAppointmentId,
        );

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
