<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Services\DashboardStatsService;
use Illuminate\Http\JsonResponse;

class AdminDashboardController extends Controller
{
    public function index(DashboardStatsService $stats): JsonResponse
    {
        return response()->json([
            'data' => $stats->getAdminStats(),
        ]);
    }
}
