<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('page_views', function (Blueprint $table): void {
            $table->id();
            $table->string('visitor_id', 64);
            $table->string('page_type', 32);
            $table->string('page_key');
            $table->string('page_title')->nullable();
            $table->string('path');
            $table->string('referrer')->nullable();
            $table->string('ip_hash', 64)->nullable();
            $table->timestamp('viewed_at');

            $table->index(['page_type', 'page_key']);
            $table->index('visitor_id');
            $table->index('viewed_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('page_views');
    }
};
