<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProductApiTest extends TestCase
{
    use RefreshDatabase;

    
public function test_admin_can_login_and_access_products_api(): void
{
    // 1. Create test admin
    User::factory()->create([
        'email' => 'admin@test.com',
        'password' => bcrypt('password123'),
        'role' => 'admin',
    ]);

    // 2. Login
    $loginResponse = $this->postJson('/api/admin/login', [
        'email' => 'admin@test.com',
        'password' => 'password123',
    ]);

    // 3. Verify login
    $loginResponse->assertStatus(200);

    // 4. Extract authentication token
    $responseData = $loginResponse->json();
    $token = $responseData['token']
        ?? $responseData['data']['token']
        ?? null;

    $this->assertNotEmpty($token, 'Login response did not contain an authentication token');

    // 5. Access protected Products API
    $productsResponse = $this->withToken($token)
        ->getJson('/api/products');

    // 6. Verify Products API
    $productsResponse->assertStatus(200);

    $productsResponse->assertJson([
        'status' => 'success',
    ]);
}

}
