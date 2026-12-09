<?php

namespace App\Http\Controllers\Api\V1;

use App\Actions\Appointments\CreateAppointmentAction;
use App\Actions\Appointments\RequestRescheduleAction;
use App\Actions\Appointments\TransitionAppointmentStatusAction;
use App\Enums\AppointmentStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Appointments\CancelAppointmentRequest;
use App\Http\Requests\Appointments\RescheduleAppointmentRequest;
use App\Http\Requests\Appointments\StoreAppointmentRequest;
use App\Http\Resources\AppointmentResource;
use App\Models\Appointment;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Symfony\Component\HttpFoundation\Response;

class ClientAppointmentController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Appointment::query()
            ->where('client_id', $request->user()->id)
            ->with(['business', 'statusHistories.changedByUser']);

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        if ($search = trim((string) $request->query('search', ''))) {
            $query->where(function ($q) use ($search): void {
                $q->where('reference_code', 'like', "%{$search}%")
                    ->orWhere('service_name_snapshot', 'like', "%{$search}%")
                    ->orWhereHas('business', fn ($bq) => $bq->where('name', 'like', "%{$search}%"));
            });
        }

        $timeframe = $request->query('timeframe');
        $now = CarbonImmutable::now('UTC');
        if ($timeframe === 'upcoming') {
            $query->where('starts_at', '>=', $now)
                ->whereIn('status', AppointmentStatus::blockingValues())
                ->orderBy('starts_at');
        } elseif ($timeframe === 'past') {
            $query->where(function ($q) use ($now): void {
                $q->where('starts_at', '<', $now)
                    ->orWhereNotIn('status', AppointmentStatus::blockingValues());
            })->orderByDesc('starts_at');
        } else {
            $query->orderByDesc('starts_at');
        }

        return AppointmentResource::collection($query->paginate(15));
    }

    public function store(StoreAppointmentRequest $request, CreateAppointmentAction $action): JsonResponse
    {
        $appointment = $action->execute($request->user(), $request->validated());

        return (new AppointmentResource($appointment))
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);
    }

    public function show(Appointment $appointment): JsonResponse
    {
        $this->authorize('view', $appointment);

        $appointment->load(['business', 'client', 'statusHistories.changedByUser']);

        return (new AppointmentResource($appointment))
            ->response()
            ->setStatusCode(Response::HTTP_OK);
    }

    public function cancel(
        CancelAppointmentRequest $request,
        Appointment $appointment,
        TransitionAppointmentStatusAction $action,
    ): JsonResponse {
        $this->authorize('cancel', $appointment);

        $updated = $action->execute(
            $appointment,
            AppointmentStatus::Cancelled,
            $request->user(),
            $request->validated('reason') ?? 'Cancelled by client',
        );

        return (new AppointmentResource($updated))
            ->response()
            ->setStatusCode(Response::HTTP_OK);
    }

    public function rescheduleRequest(
        RescheduleAppointmentRequest $request,
        Appointment $appointment,
        RequestRescheduleAction $action,
    ): JsonResponse {
        $this->authorize('reschedule', $appointment);

        $updated = $action->execute($appointment, $request->user(), $request->validated());

        return (new AppointmentResource($updated))
            ->response()
            ->setStatusCode(Response::HTTP_OK);
    }
}
