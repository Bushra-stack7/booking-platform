<?php

namespace Tests\Feature\Owner;

use App\Enums\BusinessStatus;
use App\Models\Business;
use App\Models\Service;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BusinessManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_listing_only_returns_approved_businesses(): void
    {
        $approved = Business::factory()->create(['name' => 'Approved Studio', 'status' => BusinessStatus::Approved]);
        Business::factory()->pending()->create(['name' => 'Pending Studio']);
        Business::factory()->suspended()->create(['name' => 'Suspended Studio']);

        $this->getJson('/api/v1/businesses')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.slug', $approved->slug);

        $pending = Business::where('name', 'Pending Studio')->firstOrFail();
        $this->getJson("/api/v1/businesses/{$pending->slug}")->assertNotFound();
    }

    public function test_public_search_includes_active_service_names_and_descriptions(): void
    {
        $business = Business::factory()->create();
        Service::factory()->for($business)->create([
            'name' => 'Deep Tissue Massage',
            'description' => 'Relaxing full body treatment',
            'is_active' => true,
        ]);
        Service::factory()->for($business)->create([
            'name' => 'Archived Session',
            'is_active' => false,
        ]);

        $this->getJson('/api/v1/businesses?search=Deep%20Tissue')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $business->id);

        $this->getJson('/api/v1/businesses?search=Relaxing%20full%20body')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $business->id);

        $this->getJson('/api/v1/businesses?search=Archived%20Session')
            ->assertOk()
            ->assertJsonCount(0, 'data');
    }

    public function test_owner_can_create_business_services_and_split_working_hours(): void
    {
        $owner = User::factory()->businessOwner()->create();

        $bizRes = $this->actingAs($owner)->postJson('/api/v1/owner/businesses', [
            'name' => 'Zenith Barbershop',
            'category' => 'Salon & Spa',
            'phone' => '+15551112222',
            'email' => 'hello@zenith.test',
            'address' => '100 Main St',
            'city' => 'Austin',
            'timezone' => 'America/Chicago',
            'slot_interval_minutes' => 15,
        ]);

        $bizRes->assertCreated()
            ->assertJsonPath('data.status', BusinessStatus::Pending->value);

        $businessId = $bizRes->json('data.id');

        // Reject invalid duration (not multiple of 5)
        $this->actingAs($owner)->postJson("/api/v1/owner/businesses/{$businessId}/services", [
            'name' => 'Bad Duration Cut',
            'duration_minutes' => 17,
            'price_cents' => 3000,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['duration_minutes']);

        // Valid service
        $this->actingAs($owner)->postJson("/api/v1/owner/businesses/{$businessId}/services", [
            'name' => 'Classic Haircut',
            'duration_minutes' => 30,
            'price_cents' => 3500,
            'currency' => 'usd',
        ])->assertCreated()
            ->assertJsonPath('data.currency', 'USD');

        // Overlapping split shifts rejected
        $this->actingAs($owner)->putJson("/api/v1/owner/businesses/{$businessId}/working-hours", [
            'hours' => [
                ['day_of_week' => 1, 'start_time' => '09:00', 'end_time' => '13:00', 'is_closed' => false],
                ['day_of_week' => 1, 'start_time' => '12:30', 'end_time' => '17:00', 'is_closed' => false],
            ],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['hours.1.start_time']);

        // Valid split shifts accepted
        $this->actingAs($owner)->putJson("/api/v1/owner/businesses/{$businessId}/working-hours", [
            'hours' => [
                ['day_of_week' => 1, 'start_time' => '09:00', 'end_time' => '12:00', 'is_closed' => false],
                ['day_of_week' => 1, 'start_time' => '13:00', 'end_time' => '17:00', 'is_closed' => false],
            ],
        ])->assertOk()
            ->assertJsonCount(2, 'data');
    }

    public function test_other_owner_and_client_cannot_access_foreign_business_resources(): void
    {
        $ownerA = User::factory()->businessOwner()->create();
        $ownerB = User::factory()->businessOwner()->create();
        $client = User::factory()->create();

        $business = Business::factory()->for($ownerA, 'owner')->create();
        $service = Service::factory()->for($business)->create();

        $this->actingAs($ownerB)
            ->putJson("/api/v1/owner/businesses/{$business->id}", ['name' => 'Hijacked'])
            ->assertForbidden();

        $this->actingAs($ownerB)
            ->deleteJson("/api/v1/owner/businesses/{$business->id}/services/{$service->id}")
            ->assertForbidden();

        $this->actingAs($client)
            ->getJson('/api/v1/owner/businesses')
            ->assertForbidden();
    }
}
