<?php

namespace App\Http\Controllers\Api\V1\Owner;

use App\Actions\Appointments\RespondRescheduleAction;
use App\Actions\Appointments\TransitionAppointmentStatusAction;
use App\Enums\AppointmentStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Appointments\CancelAppointmentRequest;
use App\Http\Requests\Appointments\RespondRescheduleRequest;
use App\Http\Resources\AppointmentResource;
use App\Models\Appointment;
use App\Models\Business;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Symfony\Component\HttpFoundation\Response;

class OwnerAppointmentController extends Controller
{
    public function index(Request $request, Business $business): AnonymousResourceCollection
    {
        $this->authorize('manage', $business);

        $query = $business->appointments()
            ->with(['business', 'client', 'statusHistories.changedByUser']);

        if ($from = $request->query('from')) {
            $query->where('ends_at', '>=', $from);
        }
        if ($to = $request->query('to')) {
            $query->where('starts_at', '<=', $to);
        }
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }
        if ($rescheduleStatus = $request->query('reschedule_status')) {
            $query->where('reschedule_status', $rescheduleStatus);
        }
        if ($search = trim((string) $request->query('search', ''))) {
            $query->where(function ($q) use ($search): void {
                $q->where('reference_code', 'like', "%{$search}%")
                    ->orWhere('service_name_snapshot', 'like', "%{$search}%")
                    ->orWhereHas('client', function ($cq) use ($search): void {
                        $cq->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%");
                    });
            });
        }

        $perPage = min(100, max(10, (int) $request->query('per_page', 50)));

        return AppointmentResource::collection(
            $query->orderBy('starts_at')->paginate($perPage),
        );
    }

    public function confirm(
        Request $request,
        Business $business,
        Appointment $appointment,
        TransitionAppointmentStatusAction $action,
    ): JsonResponse {
        return $this->transition($request, $business, $appointment, AppointmentStatus::Confirmed, $action, 'Confirmed by business owner');
    }

    public function complete(
        Request $request,
        Business $business,
        Appointment $appointment,
        TransitionAppointmentStatusAction $action,
    ): JsonResponse {
        return $this->transition($request, $business, $appointment, AppointmentStatus::Completed, $action, 'Marked as completed');
    }

    public function noShow(
        Request $request,
        Business $business,
        Appointment $appointment,
        TransitionAppointmentStatusAction $action,
    ): JsonResponse {
        return $this->transition($request, $business, $appointment, AppointmentStatus::NoShow, $action, 'Client marked as no-show');
    }

    public function cancel(
        CancelAppointmentRequest $request,
        Business $business,
        Appointment $appointment,
        TransitionAppointmentStatusAction $action,
    ): JsonResponse {
        return $this->transition(
            $request,
            $business,
            $appointment,
            AppointmentStatus::Cancelled,
            $action,
            $request->validated('reason') ?? 'Cancelled by business owner',
        );
    }

    public function approveReschedule(
        RespondRescheduleRequest $request,
        Business $business,
        Appointment $appointment,
        RespondRescheduleAction $action,
    ): JsonResponse {
        $this->authorize('manage', $business);

        $updated = $action->approve($appointment, $request->user(), $request->validated('note'));

        return (new AppointmentResource($updated))
            ->response()
            ->setStatusCode(Response::HTTP_OK);
    }

    public function rejectReschedule(
        RespondRescheduleRequest $request,
        Business $business,
        Appointment $appointment,
        RespondRescheduleAction $action,
    ): JsonResponse {
        $this->authorize('manage', $business);

        $updated = $action->reject($appointment, $request->user(), $request->validated('note'));

        return (new AppointmentResource($updated))
            ->response()
            ->setStatusCode(Response::HTTP_OK);
    }

    public function updateNotes(Request $request, Business $business, Appointment $appointment): JsonResponse
    {
        $this->authorize('manage', $business);

        $validated = $request->validate([
            'internal_notes' => ['nullable', 'string', 'max:2000'],
        ]);

        $appointment->update(['internal_notes' => $validated['internal_notes'] ?? null]);
        $appointment->load(['business', 'client', 'statusHistories.changedByUser']);

        return (new AppointmentResource($appointment))
            ->response()
            ->setStatusCode(Response::HTTP_OK);
    }

    private function transition(
        Request $request,
        Business $business,
        Appointment $appointment,
        AppointmentStatus $targetStatus,
        TransitionAppointmentStatusAction $action,
        string $reason,
    ): JsonResponse {
        $this->authorize('manage', $business);

        $updated = $action->execute($appointment, $targetStatus, $request->user(), $reason);

        return (new AppointmentResource($updated))
            ->response()
            ->setStatusCode(Response::HTTP_OK);
    }
}
