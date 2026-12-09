<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('businesses', function (Blueprint $table) {
            $table->foreignId('category_id')
                ->nullable()
                ->after('owner_id')
                ->constrained('categories')
                ->nullOnDelete();
            $table->string('moderation_reason', 500)->nullable()->after('status');

            $table->index('category_id', 'idx_businesses_category_id');
        });
    }

    public function down(): void
    {
        Schema::table('businesses', function (Blueprint $table) {
            $table->dropIndex('idx_businesses_category_id');
            $table->dropConstrainedForeignId('category_id');
            $table->dropColumn('moderation_reason');
        });
    }
};
