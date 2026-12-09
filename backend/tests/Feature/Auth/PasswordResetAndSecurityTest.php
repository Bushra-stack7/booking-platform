<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class PasswordResetAndSecurityTest extends TestCase
{
    use RefreshDatabase;

    public function test_forgot_and_reset_password_flow_revokes_tokens_and_sessions(): void
    {
        Notification::fake();
        config(['session.driver' => 'database']);

        $user = User::factory()->create([
            'email' => 'reset@example.com',
            'password' => 'OldPass123',
        ]);
        $user->createToken('mobile-session');
        DB::table(config('session.table'))->insert([
            'id' => 'old-session-id',
            'user_id' => $user->id,
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
            'payload' => 'test',
            'last_activity' => time(),
        ]);

        // Unknown email still returns generic 200 to prevent enumeration
        $this->postJson('/api/v1/auth/forgot-password', [
            'email' => 'nonexistent@example.com',
        ])->assertOk();
        Notification::assertNothingSent();

        // Known email triggers ResetPassword notification
        $this->postJson('/api/v1/auth/forgot-password', [
            'email' => 'reset@example.com',
        ])->assertOk();

        $capturedToken = null;
        Notification::assertSentTo($user, ResetPassword::class, function (ResetPassword $notification) use (&$capturedToken): bool {
            $capturedToken = $notification->token;

            return true;
        });

        $this->assertNotNull($capturedToken);

        $this->postJson('/api/v1/auth/reset-password', [
            'token' => $capturedToken,
            'email' => 'reset@example.com',
            'password' => 'NewPass456',
            'password_confirmation' => 'NewPass456',
        ])->assertOk();

        $this->assertDatabaseCount('personal_access_tokens', 0);
        $this->assertDatabaseMissing(config('session.table'), ['user_id' => $user->id]);

        // Old password fails, new password succeeds
        $this->postJson('/api/v1/auth/login', [
            'email' => 'reset@example.com',
            'password' => 'OldPass123',
        ])->assertUnprocessable();

        $this->postJson('/api/v1/auth/login', [
            'email' => 'reset@example.com',
            'password' => 'NewPass456',
        ])->assertOk();
    }

    public function test_profile_password_change_requires_current_password_and_admin_deactivation_revokes_sessions(): void
    {
        config(['session.driver' => 'database']);

        $admin = User::factory()->admin()->create();
        $user = User::factory()->create(['password' => 'Password123']);
        $user->createToken('api-token');

        $this->actingAs($user)
            ->patchJson('/api/v1/auth/me', [
                'current_password' => 'WrongPass1',
                'password' => 'BetterPass123',
                'password_confirmation' => 'BetterPass123',
            ])->assertUnprocessable()
            ->assertJsonValidationErrors(['current_password']);

        $this->actingAs($user)
            ->patchJson('/api/v1/auth/me', [
                'current_password' => 'Password123',
                'password' => 'BetterPass123',
                'password_confirmation' => 'BetterPass123',
            ])->assertOk();

        $this->assertDatabaseCount('personal_access_tokens', 0);

        $user->createToken('new-token');
        DB::table(config('session.table'))->insert([
            'id' => 'active-user-session',
            'user_id' => $user->id,
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
            'payload' => 'test',
            'last_activity' => time(),
        ]);

        $this->actingAs($admin)
            ->patchJson("/api/v1/admin/users/{$user->id}/status", ['is_active' => false])
            ->assertOk();

        $this->assertDatabaseCount('personal_access_tokens', 0);
        $this->assertDatabaseMissing(config('session.table'), ['user_id' => $user->id]);
    }
}
