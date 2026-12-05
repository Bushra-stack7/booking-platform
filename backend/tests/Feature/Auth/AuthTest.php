<?php

namespace Tests\Feature\Auth;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_client_can_register_and_retrieve_profile(): void
    {
        $response = $this->postJson('/api/v1/auth/register', [
            'name' => 'Jane Doe',
            'email' => 'jane@example.com',
            'phone' => '+15551234567',
            'password' => 'Password123',
            'password_confirmation' => 'Password123',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.email', 'jane@example.com')
            ->assertJsonPath('data.role', UserRole::Client->value)
            ->assertJsonPath('data.is_active', true);

        $this->assertDatabaseHas('users', [
            'email' => 'jane@example.com',
            'role' => UserRole::Client->value,
        ]);

        $this->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('data.email', 'jane@example.com');
    }

    public function test_business_owner_can_register_but_admin_role_is_rejected(): void
    {
        $this->postJson('/api/v1/auth/register', [
            'name' => 'Owner User',
            'email' => 'owner@example.com',
            'password' => 'Password123',
            'password_confirmation' => 'Password123',
            'role' => UserRole::BusinessOwner->value,
        ])->assertCreated()
            ->assertJsonPath('data.role', UserRole::BusinessOwner->value);

        $this->postJson('/api/v1/auth/register', [
            'name' => 'Fake Admin',
            'email' => 'hacker@example.com',
            'password' => 'Password123',
            'password_confirmation' => 'Password123',
            'role' => UserRole::Admin->value,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['role']);
    }

    public function test_user_can_login_update_profile_and_logout(): void
    {
        $user = User::factory()->create([
            'email' => 'alex@example.com',
            'password' => 'Password123',
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'alex@example.com',
            'password' => 'Password123',
        ])->assertOk()
            ->assertJsonPath('data.email', 'alex@example.com');

        $this->patchJson('/api/v1/auth/me', [
            'name' => 'Alex Updated',
            'phone' => '+15559876543',
        ])->assertOk()
            ->assertJsonPath('data.name', 'Alex Updated');

        $this->postJson('/api/v1/auth/logout')->assertNoContent();
    }

    public function test_login_uses_migrated_database_session_storage(): void
    {
        config(['session.driver' => 'database']);
        $user = User::factory()->create([
            'email' => 'session@example.com',
            'password' => 'Password123',
        ]);

        $this->withHeader('Origin', 'http://localhost:5173')
            ->get('/sanctum/csrf-cookie')
            ->assertNoContent();

        $this->postJson('/api/v1/auth/login', [
            'email' => 'session@example.com',
            'password' => 'Password123',
        ])->assertOk();

        $this->assertDatabaseHas(config('session.table'), [
            'user_id' => $user->id,
        ]);
    }

    public function test_inactive_user_cannot_login_or_access_authenticated_endpoints(): void
    {
        $user = User::factory()->inactive()->create([
            'email' => 'disabled@example.com',
            'password' => 'Password123',
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'disabled@example.com',
            'password' => 'Password123',
        ])->assertForbidden();

        $this->actingAs($user)
            ->getJson('/api/v1/auth/me')
            ->assertForbidden();
    }
}
