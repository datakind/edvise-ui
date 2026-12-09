<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class FeatureHeatmapTest extends TestCase
{
    use RefreshDatabase;

    public function test_feature_heatmap_proxies_filters_to_backend(): void
    {
        $user = User::factory()->create([
            'accepted_terms' => true,
            'access_type' => 'INSTITUTION',
            'inst_id' => 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
        ]);

        $jwtPayload = rtrim(strtr(base64_encode(json_encode(['exp' => time() + 3600], JSON_THROW_ON_ERROR)), '+/', '-_'), '=');
        $jwt = 'eyJhbGciOiJub25lIn0.'.$jwtPayload.'.x';

        Http::fake([
            '*/inference/feature-heatmap/*' => Http::response([
                'top_n' => 5,
                'eligible_student_count' => 2,
                'ranks' => [1, 2],
                'rows' => [['indicator' => 'GPA', 'rank_counts' => ['1' => 2, '2' => 0], 'total_count' => 2]],
            ], 200),
        ]);

        $response = $this->actingAs($user)->withSession([
            'api_jwt' => $jwt,
            'institution' => ['inst_id' => $user->inst_id],
        ])->get('/institutions/'.$user->inst_id.'/inference/feature-heatmap/123?min_score=0.5&max_score=1&top_n=5');

        $response->assertOk();
        $response->assertJsonPath('rows.0.indicator', 'GPA');
        Http::assertSent(fn (Request $request) => str_contains($request->url(), '/institutions/'.$user->inst_id.'/inference/feature-heatmap/123')
            && $request['min_score'] === '0.5'
            && $request['top_n'] === '5');
    }
}
