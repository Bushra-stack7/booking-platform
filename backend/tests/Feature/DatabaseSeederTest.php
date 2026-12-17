<?php

namespace Tests\Feature;

use App\Models\Business;
use App\Models\Category;
use App\Models\Service;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use RuntimeException;
use Tests\TestCase;

class DatabaseSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_seeding_fails_before_writes_when_demo_password_is_missing(): void
    {
        foreach ([null, '', '   '] as $password) {
            config(['app.demo_account_password' => $password]);

            try {
                app(DatabaseSeeder::class)->run();
                $this->fail('The seeder should reject missing demo password configuration.');
            } catch (RuntimeException $exception) {
                $this->assertSame(
                    'Set DEMO_ACCOUNT_PASSWORD in backend/.env before running the database seeder.',
                    $exception->getMessage(),
                );
            }

            $this->assertDatabaseCount('categories', 0);
            $this->assertDatabaseCount('users', 0);
        }
    }

    public function test_seeding_rejects_invalid_demo_password_before_writes(): void
    {
        foreach (['short', str_repeat('é', 6), "validPassword\n", '  validPassword  ', "\xC3\x28"] as $password) {
            config(['app.demo_account_password' => $password]);

            try {
                app(DatabaseSeeder::class)->run();
                $this->fail('The seeder should reject an invalid demo password.');
            } catch (RuntimeException $exception) {
                $this->assertStringContainsString('DEMO_ACCOUNT_PASSWORD', $exception->getMessage());
                $this->assertStringNotContainsString($password, $exception->getMessage());
            }

            $this->assertDatabaseCount('categories', 0);
            $this->assertDatabaseCount('users', 0);
        }
    }

    public function test_seeding_accepts_twelve_multibyte_password_characters(): void
    {
        $demoPassword = str_repeat('é', 12);
        config(['app.demo_account_password' => $demoPassword]);

        app(DatabaseSeeder::class)->run();

        $admin = User::query()->where('email', 'admin@reservly.test')->firstOrFail();
        $this->assertTrue(Hash::check($demoPassword, $admin->password));
    }

    public function test_seeding_uses_configured_password_for_new_accounts_and_preserves_existing_passwords(): void
    {
        $demoPassword = Str::random(40);
        config(['app.demo_account_password' => $demoPassword]);

        app(DatabaseSeeder::class)->run();

        $admin = User::query()->where('email', 'admin@reservly.test')->firstOrFail();
        $this->assertTrue(Hash::check($demoPassword, $admin->password));

        $existingPasswordHash = Hash::make(Str::random(40));
        $admin->password = $existingPasswordHash;
        $admin->name = 'Existing Admin Name';
        $admin->phone = '+1 555 999 9999';
        $admin->save();

        app(DatabaseSeeder::class)->run();

        $admin = $admin->fresh();
        $this->assertSame($existingPasswordHash, $admin->password);
        $this->assertSame('Existing Admin Name', $admin->name);
        $this->assertSame('+1 555 999 9999', $admin->phone);
    }

    public function test_demo_accounts_cannot_be_seeded_in_production_or_staging(): void
    {
        config(['app.demo_account_password' => Str::random(40)]);

        foreach (['production', 'staging'] as $environment) {
            $this->app->instance('env', $environment);
            config(['app.env' => $environment]);

            try {
                app(DatabaseSeeder::class)->run();
                $this->fail("The seeder should reject {$environment} environments.");
            } catch (RuntimeException $exception) {
                $this->assertSame(
                    'Demo accounts can only be seeded in local or testing environments.',
                    $exception->getMessage(),
                );
            }

            $this->assertDatabaseCount('categories', 0);
            $this->assertDatabaseCount('users', 0);
        }
    }

    public function test_repeated_seeding_is_idempotent_and_preserves_relationships(): void
    {
        config(['app.demo_account_password' => Str::random(40)]);

        app(DatabaseSeeder::class)->run();

        $this->assertDatabaseCount('categories', 6);
        $this->assertDatabaseCount('users', 5);
        $this->assertDatabaseCount('businesses', 4);
        $this->assertDatabaseCount('services', 9);
        $this->assertDatabaseCount('appointments', 5);

        app(DatabaseSeeder::class)->run();

        $this->assertDatabaseCount('categories', 6);
        $this->assertDatabaseCount('users', 5);
        $this->assertDatabaseCount('businesses', 4);
        $this->assertDatabaseCount('services', 9);
        $this->assertDatabaseCount('appointments', 5);

        $owner1 = User::query()->where('email', 'owner@reservly.test')->firstOrFail();
        $owner2 = User::query()->where('email', 'trainer@reservly.test')->firstOrFail();

        $this->assertSame($owner1->id, Business::query()->where('slug', 'aura-wellness-studio')->firstOrFail()->owner_id);
        $this->assertSame($owner1->id, Business::query()->where('slug', 'atelier-noir-salon')->firstOrFail()->owner_id);
        $this->assertSame($owner2->id, Business::query()->where('slug', 'apex-kinetic-coaching')->firstOrFail()->owner_id);
        $this->assertSame($owner2->id, Business::query()->where('slug', 'lumiere-skin-lounge')->firstOrFail()->owner_id);

        $aura = Business::query()->where('slug', 'aura-wellness-studio')->firstOrFail();
        $this->assertSame($aura->id, Service::query()->where('name', 'Deep Tissue Recovery Massage')->firstOrFail()->business_id);
    }

    public function test_existing_demo_information_is_not_unnecessarily_overwritten(): void
    {
        config(['app.demo_account_password' => Str::random(40)]);
        app(DatabaseSeeder::class)->run();

        $category = Category::query()->where('slug', 'beauty-spa')->firstOrFail();
        $category->description = 'Existing category description';
        $category->save();

        $aura = Business::query()->where('slug', 'aura-wellness-studio')->firstOrFail();
        $aura->name = 'Existing Aura Name';
        $aura->save();

        $massage = Service::query()->where('name', 'Deep Tissue Recovery Massage')->firstOrFail();
        $massage->description = 'Existing massage description';
        $massage->save();

        app(DatabaseSeeder::class)->run();

        $this->assertSame('Existing category description', $category->fresh()->description);
        $this->assertSame('Existing Aura Name', $aura->fresh()->name);
        $this->assertSame('Existing massage description', $massage->fresh()->description);
    }

    public function test_demo_business_cannot_be_reassigned_to_a_different_demo_owner(): void
    {
        config(['app.demo_account_password' => Str::random(40)]);
        app(DatabaseSeeder::class)->run();

        $aura = Business::query()->where('slug', 'aura-wellness-studio')->firstOrFail();
        $trainer = User::query()->where('email', 'trainer@reservly.test')->firstOrFail();
        $aura->owner_id = $trainer->id;
        $aura->save();

        try {
            app(DatabaseSeeder::class)->run();
            $this->fail('The seeder should reject a demo business assigned to the wrong demo owner.');
        } catch (RuntimeException $exception) {
            $this->assertSame(
                'An existing record conflicts with a reserved demo business identity.',
                $exception->getMessage(),
            );
        }

        $this->assertSame($trainer->id, $aura->fresh()->owner_id);
    }
}
