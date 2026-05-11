<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        RateLimiter::for('admin-auth', function (Request $request) {
            $email = strtolower((string) $request->input('email', ''));
            $key = ($email !== '' ? $email : 'guest').'|'.$request->ip().'|'.$request->path();

            return Limit::perMinute(5)
                ->by($key)
                ->response(function () {
                    return response()->json([
                        'message' => 'Muitas tentativas de login. Aguarde um minuto antes de tentar novamente.',
                    ], 429);
                });
        });
    }
}
