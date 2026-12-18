<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        // Existing Admin Authorization
        Gate::define("admin", function ($user) {
            return $user->role === "admin";
        });

        // Login Rate Limiter
        RateLimiter::for('login', function (Request $request) {
            return Limit::perMinute(5)->by(
                strtolower((string) $request->input('email')) . '|' . $request->ip()
            );
        });

        //register Rate Limiter
        RateLimiter::for('register', function (Request $request) {
         return Limit::perMinute(3)->by($request->ip());
        });

        //Product Rate Limiter
        RateLimiter::for('products', function (Request $request){
        return Limit::perMinute(60)->by($request->ip());
    });
}
}