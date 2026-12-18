<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use App\Models\User;

class AuthController extends Controller
{
    // User registration
    public function register(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email',
            'password' => 'required|string|min:8|confirmed',
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'role' => 'user',
        ]);

        $token = $user->createToken(
        'auth_token',
        ['products:read']
        )->plainTextToken;

        return response()->json([
            'message' => 'User registered successfully',
            'user' => $user,
            'token' => $token,
            'token_type' => 'Bearer',
        ], 201);
    }

    // User and Admin login
    public function login(Request $request, string $role)
    {
        $validated = $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $user = User::where('email', $validated['email'])->first();

        if (
            !$user ||
            !Hash::check($validated['password'], $user->password)
        ) {
            return response()->json([
                'message' => 'Invalid email or password.',
            ], 401);
        }

        // Enforce portal-specific role
        if ($user->role !== $role) {
            return response()->json([
                'message' => 'You are not authorized to access this portal.',
            ], 403);
        }

        $abilities = $role === 'admin'
    ? [
        'products:read',
        'products:create',
        'products:update',
        'products:delete',
    ]
    : [
        'products:read',
    ];

$token = $user->createToken('auth_token', $abilities)->plainTextToken;

        return response()->json([
            'message' => 'Login successful',
            'user' => $user,
            'token' => $token,
            'token_type' => 'Bearer',
        ], 200);
    }


    
// Change Password (User and Admin)

public function changePassword(Request $request)
{
    $validated = $request->validate([
        'old_password' => 'required|string',
        'new_password' => 'required|string|min:8|confirmed|different:old_password',
    ]);

    $user = $request->user();

    // Verify old password
    if (!Hash::check($validated['old_password'], $user->password)) {
        return response()->json([
            'status' => 'error',
            'message' => 'Old password is incorrect.',
        ], 400);
    }

    // Update new password
    $user->password = Hash::make($validated['new_password']);
    $user->save();

    // Revoke all existing Sanctum tokens
    $user->tokens()->delete();

    return response()->json([
        'status' => 'success',
        'message' => 'Password changed successfully. Please login again.',
    ], 200);
}


    // Logout
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Logout successful',
        ]);
    }
}
