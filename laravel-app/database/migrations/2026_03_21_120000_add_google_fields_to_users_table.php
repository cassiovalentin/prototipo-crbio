<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->string('auth_provider')->nullable()->after('email');
            $table->string('google_id')->nullable()->unique()->after('auth_provider');
            $table->string('avatar_url')->nullable()->after('google_id');
            $table->boolean('can_access_dashboard')->default(false)->after('avatar_url');
        });

        DB::table('users')->update(['can_access_dashboard' => true]);
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->dropColumn([
                'auth_provider',
                'google_id',
                'avatar_url',
                'can_access_dashboard',
            ]);
        });
    }
};
