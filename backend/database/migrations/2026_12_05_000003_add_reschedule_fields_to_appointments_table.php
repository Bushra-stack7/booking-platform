<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('appointments', function (Blueprint $table) {
            $table->string('reschedule_status', 32)->nullable()->after('confirmed_at');
            $table->dateTime('reschedule_requested_starts_at')->nullable()->after('reschedule_status');
            $table->dateTime('reschedule_requested_ends_at')->nullable()->after('reschedule_requested_starts_at');
            $table->string('reschedule_reason', 500)->nullable()->after('reschedule_requested_ends_at');
            $table->dateTime('reschedule_requested_at')->nullable()->after('reschedule_reason');
            $table->dateTime('reschedule_responded_at')->nullable()->after('reschedule_requested_at');
            $table->string('reschedule_response_note', 500)->nullable()->after('reschedule_responded_at');

            $table->index(['business_id', 'reschedule_status'], 'idx_appt_biz_reschedule_status');
        });
    }

    public function down(): void
    {
        Schema::table('appointments', function (Blueprint $table) {
            $table->dropIndex('idx_appt_biz_reschedule_status');
            $table->dropColumn([
                'reschedule_status',
                'reschedule_requested_starts_at',
                'reschedule_requested_ends_at',
                'reschedule_reason',
                'reschedule_requested_at',
                'reschedule_responded_at',
                'reschedule_response_note',
            ]);
        });
    }
};
