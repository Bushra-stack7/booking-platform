<?php

use App\Enums\AppointmentStatus;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('appointments', function (Blueprint $table) {
            $table->id();
            $table->char('reference_code', 12)->unique();
            $table->foreignId('business_id')->constrained('businesses');
            $table->foreignId('service_id')->constrained('services');
            $table->foreignId('client_id')->constrained('users');
            $table->string('service_name_snapshot', 150);
            $table->unsignedSmallInteger('duration_minutes_snapshot');
            $table->unsignedInteger('price_cents_snapshot');
            $table->char('currency_snapshot', 3);
            $table->dateTime('starts_at');
            $table->dateTime('ends_at');
            $table->string('status', 32)->default(AppointmentStatus::Pending->value);
            $table->text('client_notes')->nullable();
            $table->text('internal_notes')->nullable();
            $table->string('cancellation_reason', 500)->nullable();
            $table->foreignId('cancelled_by')->nullable()->constrained('users');
            $table->dateTime('cancelled_at')->nullable();
            $table->dateTime('confirmed_at')->nullable();
            $table->timestamps();

            $table->index(['business_id', 'starts_at', 'ends_at', 'status'], 'idx_appt_biz_window_status');
            $table->index(['client_id', 'starts_at'], 'idx_appt_client_starts');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('appointments');
    }
};
