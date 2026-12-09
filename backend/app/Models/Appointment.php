<?php

namespace App\Models;

use App\Enums\AppointmentStatus;
use App\Enums\RescheduleStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Appointment extends Model
{
    use HasFactory;

    /**
     * Only editable note fields are fillable; scheduling, pricing, and status are controlled by Actions.
     *
     * @var list<string>
     */
    protected $fillable = [
        'client_notes',
        'internal_notes',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'cancelled_at' => 'datetime',
            'confirmed_at' => 'datetime',
            'reschedule_requested_starts_at' => 'datetime',
            'reschedule_requested_ends_at' => 'datetime',
            'reschedule_requested_at' => 'datetime',
            'reschedule_responded_at' => 'datetime',
            'status' => AppointmentStatus::class,
            'reschedule_status' => RescheduleStatus::class,
            'duration_minutes_snapshot' => 'integer',
            'price_cents_snapshot' => 'integer',
        ];
    }

    public function business(): BelongsTo
    {
        return $this->belongsTo(Business::class);
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(User::class, 'client_id');
    }

    public function cancelledByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cancelled_by');
    }

    public function statusHistories(): HasMany
    {
        return $this->hasMany(AppointmentStatusHistory::class)->orderBy('created_at')->orderBy('id');
    }
}
