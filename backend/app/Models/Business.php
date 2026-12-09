<?php

namespace App\Models;

use App\Enums\BusinessStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Business extends Model
{
    use HasFactory, SoftDeletes;

    /**
     * Excludes 'owner_id', 'status', and 'moderation_reason' so ownership and moderation are assigned explicitly.
     *
     * @var list<string>
     */
    protected $fillable = [
        'category_id',
        'name',
        'slug',
        'description',
        'category',
        'phone',
        'email',
        'address',
        'city',
        'timezone',
        'auto_confirm_bookings',
        'slot_interval_minutes',
        'booking_lead_time_minutes',
        'max_advance_booking_days',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => BusinessStatus::class,
            'auto_confirm_bookings' => 'boolean',
            'slot_interval_minutes' => 'integer',
            'booking_lead_time_minutes' => 'integer',
            'max_advance_booking_days' => 'integer',
        ];
    }

    public function scopeApproved(Builder $query): Builder
    {
        return $query->where('status', BusinessStatus::Approved->value);
    }

    public function isApproved(): bool
    {
        return $this->status === BusinessStatus::Approved;
    }

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    public function categoryRecord(): BelongsTo
    {
        return $this->belongsTo(Category::class, 'category_id');
    }

    public function services(): HasMany
    {
        return $this->hasMany(Service::class);
    }

    public function workingHours(): HasMany
    {
        return $this->hasMany(BusinessWorkingHour::class);
    }

    public function timeOffs(): HasMany
    {
        return $this->hasMany(BusinessTimeOff::class);
    }

    public function appointments(): HasMany
    {
        return $this->hasMany(Appointment::class);
    }
}
