<?php

use App\Enums\BusinessStatus;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('businesses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('owner_id')->constrained('users')->cascadeOnDelete();
            $table->string('name', 150);
            $table->string('slug', 170)->unique();
            $table->text('description')->nullable();
            $table->string('category', 80);
            $table->string('phone', 30);
            $table->string('email');
            $table->string('address');
            $table->string('city', 100);
            $table->string('timezone', 64)->default('UTC');
            $table->string('status', 32)->default(BusinessStatus::Pending->value);
            $table->boolean('auto_confirm_bookings')->default(false);
            $table->unsignedSmallInteger('slot_interval_minutes')->default(15);
            $table->unsignedInteger('booking_lead_time_minutes')->default(60);
            $table->unsignedSmallInteger('max_advance_booking_days')->default(60);
            $table->timestamps();
            $table->softDeletes();

            $table->index(['status', 'city'], 'idx_businesses_status_city');
            $table->index('category', 'idx_businesses_category');
            $table->index('owner_id', 'idx_businesses_owner');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('businesses');
    }
};
