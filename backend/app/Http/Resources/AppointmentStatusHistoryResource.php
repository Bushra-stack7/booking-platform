<?php

namespace App\Http\Resources;

use App\Models\AppointmentStatusHistory;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin AppointmentStatusHistory */
class AppointmentStatusHistoryResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'from_status' => $this->from_status,
            'to_status' => $this->to_status,
            'reason' => $this->reason,
            'metadata' => $this->metadata,
            'changed_by' => $this->whenLoaded('changedByUser', fn () => $this->changedByUser ? [
                'id' => $this->changedByUser->id,
                'name' => $this->changedByUser->name,
                'role' => $this->changedByUser->role?->value,
            ] : null),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
