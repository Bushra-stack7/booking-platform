<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Business */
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
            'auto_confirm_bookings' => $this->auto_confirm_bookings,
            'slot_interval_minutes' => $this->slot_interval_minutes,
            'booking_lead_time_minutes' => $this->booking_lead_time_minutes,
            'max_advance_booking_days' => $this->max_advance_booking_days,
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
