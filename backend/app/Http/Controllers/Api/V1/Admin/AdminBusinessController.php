<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\BusinessStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\BusinessResource;
use App\Models\Business;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;

class AdminBusinessController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Business::query()->with('owner');

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        if ($search = trim((string) $request->query('search', ''))) {
            $query->where(function ($q) use ($search): void {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('city', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        return BusinessResource::collection($query->latest()->paginate(20));
    }

    public function updateStatus(Request $request, Business $business): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'string', Rule::enum(BusinessStatus::class)],
        ]);

        $business->status = BusinessStatus::from($validated['status']);
        $business->save();
        $business->load('owner');

        return (new BusinessResource($business))
            ->response()
            ->setStatusCode(Response::HTTP_OK);
    }
}
