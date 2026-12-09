<?php

namespace Tests\Feature\Admin;

use App\Enums\AppointmentStatus;
use App\Enums\BusinessStatus;
use App\Models\Appointment;
use App\Models\Business;
use App\Models\Category;
use App\Models\Service;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminCategoryAndModerationTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_crud_categories_and_non_admin_is_forbidden(): void
    {
        $admin = User::factory()->admin()->create();
        $client = User::factory()->create();

        $this->actingAs($client)
            ->postJson('/api/v1/admin/categories', ['name' => 'Unauthorized'])
            ->assertForbidden();

        $create = $this->actingAs($admin)
            ->postJson('/api/v1/admin/categories', [
                'name' => 'Hair & Styling',
                'description' => 'Cuts, color, and blowouts.',
                'icon' => 'scissors',
                'sort_order' => 1,
            ])->assertCreated()
            ->assertJsonPath('data.slug', 'hair-styling');

        $categoryId = $create->json('data.id');

        $business = Business::factory()->create([
            'category_id' => $categoryId,
            'category' => 'Hair & Styling',
            'status' => BusinessStatus::Approved,
        ]);

        // Public categories lists active category with approved count
        $this->getJson('/api/v1/categories')
            ->assertOk()
            ->assertJsonPath('data.0.businesses_count', 1);

        // Updating category name syncs linked businesses
        $this->actingAs($admin)
            ->putJson("/api/v1/admin/categories/{$categoryId}", [
                'name' => 'Hair Salons',
            ])->assertOk();

        $this->assertDatabaseHas('businesses', [
            'id' => $business->id,
            'category' => 'Hair Salons',
        ]);

        // Cannot delete category while linked to business
        $this->actingAs($admin)
            ->deleteJson("/api/v1/admin/categories/{$categoryId}")
            ->assertUnprocessable();

        // Empty category can be deleted
        $empty = Category::factory()->create(['name' => 'Temporary Category']);
        $this->actingAs($admin)
            ->deleteJson("/api/v1/admin/categories/{$empty->id}")
            ->assertNoContent();
    }

    public function test_admin_can_reject_business_with_reason_and_cancel_appointment(): void
    {
        $admin = User::factory()->admin()->create();
        $client = User::factory()->create();
        $business = Business::factory()->pending()->create();
        $service = Service::factory()->for($business)->create();

        $this->actingAs($admin)
            ->patchJson("/api/v1/admin/businesses/{$business->id}/status", [
                'status' => BusinessStatus::Rejected->value,
                'moderation_reason' => 'Incomplete address verification',
            ])->assertOk()
            ->assertJsonPath('data.status', BusinessStatus::Rejected->value)
            ->assertJsonPath('data.moderation_reason', 'Incomplete address verification');

        $appt = new Appointment;
        $appt->reference_code = 'BK-ADMCAN1';
        $appt->business_id = $business->id;
        $appt->service_id = $service->id;
        $appt->client_id = $client->id;
        $appt->service_name_snapshot = $service->name;
        $appt->duration_minutes_snapshot = 30;
        $appt->price_cents_snapshot = 4000;
        $appt->currency_snapshot = 'USD';
        $appt->starts_at = CarbonImmutable::now('UTC')->addDays(2);
        $appt->ends_at = CarbonImmutable::now('UTC')->addDays(2)->addMinutes(30);
        $appt->status = AppointmentStatus::Confirmed;
        $appt->save();

        $this->actingAs($admin)
            ->postJson("/api/v1/admin/appointments/{$appt->id}/cancel", [
                'reason' => 'Dispute resolved by support',
            ])->assertOk()
            ->assertJsonPath('data.status', AppointmentStatus::Cancelled->value)
            ->assertJsonPath('data.cancellation_reason', 'Dispute resolved by support');
    }
}
