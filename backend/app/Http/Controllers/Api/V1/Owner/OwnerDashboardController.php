<?php

namespace App\Http\Controllers\Api\V1\Owner;

use App\Http\Controllers\Controller;
use App\Models\Business;
use App\Services\DashboardStatsService;
use Illuminate\Http\JsonResponse;

class OwnerDashboardController extends Controller
{
    public function show(Business $business, DashboardStatsService $stats): JsonResponse
    {
        $this->authorize('manage', $business);

        return response()->json([
            'data' => $stats->getOwnerStats($business),
        ]);
    }
}
