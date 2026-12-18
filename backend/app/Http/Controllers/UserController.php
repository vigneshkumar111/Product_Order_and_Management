<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;

class UserController extends Controller
{
    // Get all registered normal users
    public function index(): JsonResponse
    {
        $users = User::query()
            ->where('role', 'user')
            ->select([
                'id',
                'name',
                'email',
                'created_at'
            ])
            ->latest()
            ->get();

        return response()->json([
            'message' => 'Users retrieved successfully.',
            'data' => $users,
        ], 200);
    }
    // Delete a registered user
public function destroy(int $id): JsonResponse
{
    // Find only normal users
    $user = User::where('role', 'user')->find($id);

    // Check whether user exists
    if (!$user) {
        return response()->json([
            'message' => 'User not found.'
        ], 404);
    }

    // Revoke all login tokens of this user
    $user->tokens()->delete();

    // Delete user from database
    $user->delete();

    return response()->json([
        'message' => 'User account deleted successfully.'
    ], 200);
}
}
