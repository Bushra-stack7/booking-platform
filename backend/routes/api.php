<?php

use App\Http\Controllers\Api\V1\Admin\AdminAppointmentController;
use App\Http\Controllers\Api\V1\Admin\AdminBusinessController;
use App\Http\Controllers\Api\V1\Admin\AdminCategoryController;
use App\Http\Controllers\Api\V1\Admin\AdminDashboardController;
use App\Http\Controllers\Api\V1\Admin\AdminUserController;
use App\Http\Controllers\Api\V1\Auth\AuthController;
use App\Http\Controllers\Api\V1\ClientAppointmentController;
use App\Http\Controllers\Api\V1\Owner\BusinessController as OwnerBusinessController;
use App\Http\Controllers\Api\V1\Owner\OwnerAppointmentController;
use App\Http\Controllers\Api\V1\Owner\OwnerDashboardController;
use App\Http\Controllers\Api\V1\Owner\ServiceController as OwnerServiceController;
use App\Http\Controllers\Api\V1\Owner\TimeOffController as OwnerTimeOffController;
use App\Http\Controllers\Api\V1\Owner\WorkingHourController as OwnerWorkingHourController;
use App\Http\Controllers\Api\V1\PublicBusinessController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->middleware('throttle:api')->group(function (): void {
    // Authentication
    Route::prefix('auth')->group(function (): void {
        Route::middleware('throttle:auth')->group(function (): void {
            Route::post('/register', [AuthController::class, 'register']);
            Route::post('/login', [AuthController::class, 'login']);
            Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
            Route::post('/reset-password', [AuthController::class, 'resetPassword']);
        });

        Route::middleware(['auth:sanctum', 'active'])->group(function (): void {
            Route::post('/logout', [AuthController::class, 'logout']);
            Route::get('/me', [AuthController::class, 'me']);
            Route::patch('/me', [AuthController::class, 'updateProfile']);
        });
    });

    // Public business discovery & live availability
    Route::get('/categories', [PublicBusinessController::class, 'categories']);
    Route::get('/businesses', [PublicBusinessController::class, 'index']);
    Route::get('/businesses/{slug}', [PublicBusinessController::class, 'show']);
    Route::get('/businesses/{slug}/availability', [PublicBusinessController::class, 'availability']);

    // Client bookings
    Route::middleware(['auth:sanctum', 'active'])->group(function (): void {
        Route::get('/appointments', [ClientAppointmentController::class, 'index']);
        Route::post('/appointments', [ClientAppointmentController::class, 'store'])->middleware('throttle:bookings');
        Route::get('/appointments/{appointment}', [ClientAppointmentController::class, 'show']);
        Route::post('/appointments/{appointment}/cancel', [ClientAppointmentController::class, 'cancel']);
        Route::post('/appointments/{appointment}/reschedule-request', [ClientAppointmentController::class, 'rescheduleRequest']);
    });

    // Business owner endpoints
    Route::prefix('owner')
        ->middleware(['auth:sanctum', 'active', 'role:business_owner'])
        ->scopeBindings()
        ->group(function (): void {
            Route::get('/businesses', [OwnerBusinessController::class, 'index']);
            Route::post('/businesses', [OwnerBusinessController::class, 'store']);
            Route::get('/businesses/{business}', [OwnerBusinessController::class, 'show']);
            Route::put('/businesses/{business}', [OwnerBusinessController::class, 'update']);
            Route::get('/businesses/{business}/dashboard', [OwnerDashboardController::class, 'show']);

            Route::get('/businesses/{business}/services', [OwnerServiceController::class, 'index']);
            Route::post('/businesses/{business}/services', [OwnerServiceController::class, 'store']);
            Route::put('/businesses/{business}/services/{service}', [OwnerServiceController::class, 'update']);
            Route::delete('/businesses/{business}/services/{service}', [OwnerServiceController::class, 'destroy']);

            Route::get('/businesses/{business}/working-hours', [OwnerWorkingHourController::class, 'index']);
            Route::put('/businesses/{business}/working-hours', [OwnerWorkingHourController::class, 'upsert']);

            Route::get('/businesses/{business}/time-offs', [OwnerTimeOffController::class, 'index']);
            Route::post('/businesses/{business}/time-offs', [OwnerTimeOffController::class, 'store']);
            Route::delete('/businesses/{business}/time-offs/{timeOff}', [OwnerTimeOffController::class, 'destroy']);

            Route::get('/businesses/{business}/appointments', [OwnerAppointmentController::class, 'index']);
            Route::post('/businesses/{business}/appointments/{appointment}/confirm', [OwnerAppointmentController::class, 'confirm']);
            Route::post('/businesses/{business}/appointments/{appointment}/complete', [OwnerAppointmentController::class, 'complete']);
            Route::post('/businesses/{business}/appointments/{appointment}/no-show', [OwnerAppointmentController::class, 'noShow']);
            Route::post('/businesses/{business}/appointments/{appointment}/cancel', [OwnerAppointmentController::class, 'cancel']);
            Route::post('/businesses/{business}/appointments/{appointment}/reschedule/approve', [OwnerAppointmentController::class, 'approveReschedule']);
            Route::post('/businesses/{business}/appointments/{appointment}/reschedule/reject', [OwnerAppointmentController::class, 'rejectReschedule']);
            Route::patch('/businesses/{business}/appointments/{appointment}/notes', [OwnerAppointmentController::class, 'updateNotes']);
        });

    // Administrator endpoints
    Route::prefix('admin')
        ->middleware(['auth:sanctum', 'active', 'role:admin'])
        ->group(function (): void {
            Route::get('/dashboard', [AdminDashboardController::class, 'index']);
            Route::get('/categories', [AdminCategoryController::class, 'index']);
            Route::post('/categories', [AdminCategoryController::class, 'store']);
            Route::put('/categories/{category}', [AdminCategoryController::class, 'update']);
            Route::delete('/categories/{category}', [AdminCategoryController::class, 'destroy']);
            Route::get('/businesses', [AdminBusinessController::class, 'index']);
            Route::patch('/businesses/{business}/status', [AdminBusinessController::class, 'updateStatus']);
            Route::get('/users', [AdminUserController::class, 'index']);
            Route::patch('/users/{user}/status', [AdminUserController::class, 'updateStatus']);
            Route::get('/appointments', [AdminAppointmentController::class, 'index']);
            Route::post('/appointments/{appointment}/cancel', [AdminAppointmentController::class, 'cancel']);
        });
});
