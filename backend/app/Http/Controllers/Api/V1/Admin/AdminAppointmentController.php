<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Actions\Appointments\TransitionAppointmentStatusAction;
use App\Enums\AppointmentStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Appointments\CancelAppointmentRequest;
use App\Http\Resources\AppointmentResource;
use App\Models\Appointment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Symfony\Component\HttpFoundation\Response;

class AdminAppointmentController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Appointment::query()->with(['business', 'client', 'statusHistories.changedByUser']);

        if ($businessId = $request->query('business_id')) {
            $query->where('business_id', $businessId);
        }
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }
        if ($from = $request->query('from')) {
            $query->where('starts_at', '>=', $from);
        }
        if ($to = $request->query('to')) {
            $query->where('starts_at', '<=', $to);
        }
        if ($search = trim((string) $request->query('search', ''))) {
            $query->where(function ($q) use ($search): void {
                $q->where('reference_code', 'like', "%{$search}%")
                    ->orWhere('service_name_snapshot', 'like', "%{$search}%")
                    ->orWhereHas('business', fn ($bq) => $bq->where('name', 'like', "%{$search}%"))
                    ->orWhereHas('client', function ($cq) use ($search): void {
                        $cq->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%");
                    });
            });
        }

        return AppointmentResource::collection($query->orderByDesc('starts_at')->paginate(25));
    }

    public function cancel(
        CancelAppointmentRequest $request,
        Appointment $appointment,
        TransitionAppointmentStatusAction $action,
    ): JsonResponse {
        $updated = $action->execute(
            $appointment,
            AppointmentStatus::Cancelled,
            $request->user(),
            $request->validated('reason') ?? 'Cancelled by platform administrator',
        );

        return (new AppointmentResource($updated))
            ->response()
            ->setStatusCode(Response::HTTP_OK);
    }
}
