<?php

use App\Enums\UserRole;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('phone', 30)->nullable()->after('password');
            $table->string('role', 32)->default(UserRole::Client->value)->after('phone');
            $table->boolean('is_active')->default(true)->after('role');
            $table->softDeletes();

            $table->index(['role', 'is_active'], 'idx_users_role_active');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex('idx_users_role_active');
            $table->dropSoftDeletes();
            $table->dropColumn(['phone', 'role', 'is_active']);
        });
    }
};
