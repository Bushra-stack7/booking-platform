<?php

namespace App\Http\Resources;

use App\Models\Business;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Business */
class BusinessResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'owner_id' => $this->owner_id,
            'category_id' => $this->category_id,
            'name' => $this->name,
            'slug' => $this->slug,
            'description' => $this->description,
            'category' => $this->category,
            'phone' => $this->phone,
            'email' => $this->email,
            'address' => $this->address,
            'city' => $this->city,
            'timezone' => $this->timezone,
            'status' => $this->status?->value,
            'moderation_reason' => $this->moderation_reason,
            'auto_confirm_bookings' => $this->auto_confirm_bookings,
            'slot_interval_minutes' => $this->slot_interval_minutes,
            'booking_lead_time_minutes' => $this->booking_lead_time_minutes,
            'max_advance_booking_days' => $this->max_advance_booking_days,
            'services_count' => $this->whenCounted('services'),
            'appointments_count' => $this->whenCounted('appointments'),
            'created_at' => $this->created_at?->toIso8601String(),
            'owner' => $this->whenLoaded('owner', fn () => [
                'id' => $this->owner->id,
                'name' => $this->owner->name,
                'email' => $this->owner->email,
            ]),
            'services' => ServiceResource::collection($this->whenLoaded('services')),
            'working_hours' => WorkingHourResource::collection($this->whenLoaded('workingHours')),
        ];
    }
}
