<?php

namespace Tests\Feature;

use App\Models\Invite;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class InviteSearchTest extends TestCase
{
    use RefreshDatabase;

    public function test_search_filters_invites_by_partial_email(): void
    {
        $admin = User::factory()->create([
            'access_type' => 'DATAKINDER',
            'invite_validated' => true,
            'accepted_terms' => true,
        ]);
        Invite::create(['email' => 'ada@school.edu', 'role' => 'MODEL_OWNER']);
        Invite::create(['email' => 'grace@college.edu', 'role' => 'MODEL_OWNER']);

        $this->actingAs($admin)
            ->get(route('admin.invites', ['search' => 'COLLEGE']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Invites')
                ->has('invites.data', 1)
                ->where('invites.data.0.email', 'grace@college.edu'));
    }
}
