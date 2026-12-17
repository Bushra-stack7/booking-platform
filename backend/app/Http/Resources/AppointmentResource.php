<?php

namespace App\Http\Resources;

use App\Models\Appointment;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Appointment */
class AppointmentResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $viewer = $request->user();
        $canSeeInternalNotes = $viewer !== null
            && ($viewer->isAdmin() || $this->business?->owner_id === $viewer->id);

        return [
            'id' => $this->id,
            'reference_code' => $this->reference_code,
            'business_id' => $this->business_id,
            'service_id' => $this->service_id,
            'client_id' => $this->client_id,
            'service_name' => $this->service_name_snapshot,
            'duration_minutes' => $this->duration_minutes_snapshot,
            'price_cents' => $this->price_cents_snapshot,
            'currency' => $this->currency_snapshot,
            'starts_at' => $this->starts_at?->toIso8601String(),
            'ends_at' => $this->ends_at?->toIso8601String(),
            'status' => $this->status?->value,
            'client_notes' => $this->client_notes,
            'internal_notes' => $this->when($canSeeInternalNotes, $this->internal_notes),
            'cancellation_reason' => $this->cancellation_reason,
            'confirmed_at' => $this->confirmed_at?->toIso8601String(),
            'cancelled_at' => $this->cancelled_at?->toIso8601String(),
            'reschedule_status' => $this->reschedule_status?->value,
            'reschedule_requested_starts_at' => $this->reschedule_requested_starts_at?->toIso8601String(),
            'reschedule_requested_ends_at' => $this->reschedule_requested_ends_at?->toIso8601String(),
            'reschedule_reason' => $this->reschedule_reason,
            'reschedule_requested_at' => $this->reschedule_requested_at?->toIso8601String(),
            'reschedule_responded_at' => $this->reschedule_responded_at?->toIso8601String(),
            'reschedule_response_note' => $this->reschedule_response_note,
            'created_at' => $this->created_at?->toIso8601String(),
            'business' => $this->whenLoaded('business', fn () => [
                'id' => $this->business->id,
                'name' => $this->business->name,
                'slug' => $this->business->slug,
                'city' => $this->business->city,
                'address' => $this->business->address,
                'phone' => $this->business->phone,
                'timezone' => $this->business->timezone,
            ]),
            'client' => $this->whenLoaded('client', fn () => [
                'id' => $this->client->id,
                'name' => $this->client->name,
                'email' => $this->client->email,
                'phone' => $this->client->phone,
            ]),
            'status_histories' => AppointmentStatusHistoryResource::collection($this->whenLoaded('statusHistories')),
        ];
    }
}
