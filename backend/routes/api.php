<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\OrderController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;


// Registration
Route::post('/register', [AuthController::class, 'register'])
    ->middleware('throttle:register');


// User Login
Route::post('/user/login', function (Request $request) {
    return app(AuthController::class)->login($request, 'user');
})->middleware('throttle:login');


// Admin Login
Route::post('/admin/login', function (Request $request) {
    return app(AuthController::class)->login($request, 'admin');
})->middleware('throttle:login');


// Authenticated User Details
Route::middleware('auth:sanctum')
    ->get('/user', function (Request $request) {
        return response()->json([
            'message' => 'Authenticated successfully',
            'user' => $request->user()
        ]);
    });


// Logout
Route::middleware('auth:sanctum')
    ->post('/logout', [AuthController::class, 'logout']);


// Change Password
Route::middleware('auth:sanctum')
    ->put('/change-password', [AuthController::class, 'changePassword']);


// Authenticated Customer and Admin Order APIs
Route::middleware('auth:sanctum')->group(function () {

    // Place an order
    Route::post('/orders', [OrderController::class, 'store']);

    // View only the authenticated user's orders
    Route::get('/orders', [OrderController::class, 'myOrders']);

});


// Admin Only APIs
Route::middleware(['auth:sanctum', 'can:admin'])->group(function () {

    Route::get('/admin-only', function () {
        return response()->json([
            'message' => 'Welcome, Admin'
        ]);
    });

    Route::get('/admin/users', [UserController::class, 'index']);

    Route::delete('/admin/users/{id}', [UserController::class, 'destroy']);

    Route::get('/admin/orders', [OrderController::class, 'index']);

    Route::get('/categories', [CategoryController::class, 'index']);

    Route::post('/categories', [CategoryController::class, 'store']);

    Route::put('/categories/{id}', [CategoryController::class, 'update']);

    Route::delete('/categories/{id}', [CategoryController::class, 'destroy']);
});


// Product APIs

// View Products - User and Admin
Route::middleware([
    'auth:sanctum',
    'abilities:products:read',
    'throttle:products'
])->get('/products', [ProductController::class, 'index']);


// Add Product - Admin Only
Route::middleware([
    'auth:sanctum',
    'abilities:products:create',
    'can:admin'
])->post('/products', [ProductController::class, 'store']);


// Update Product - Admin Only
Route::middleware([
    'auth:sanctum',
    'abilities:products:update',
    'can:admin'
])->put('/products/{id}', [ProductController::class, 'update']);


// Delete Product - Admin Only
Route::middleware([
    'auth:sanctum',
    'abilities:products:delete',
    'can:admin'
])->delete('/products/{id}', [ProductController::class, 'destroy']);