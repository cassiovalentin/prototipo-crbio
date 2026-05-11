<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('site_pages', function (Blueprint $table): void {
            $table->string('nav_label')->nullable()->after('slug');
            $table->boolean('show_in_header')->default(false)->after('is_published');
            $table->boolean('show_in_footer')->default(false)->after('show_in_header');
            $table->unsignedInteger('sort_order')->default(0)->after('show_in_footer');
        });

        DB::table('site_pages')->where('slug', 'home')->update([
            'nav_label' => 'Inicio',
            'show_in_header' => true,
            'show_in_footer' => true,
            'sort_order' => 0,
        ]);

        DB::table('site_pages')->where('slug', 'sobre')->update([
            'nav_label' => 'Sobre',
            'show_in_header' => true,
            'show_in_footer' => true,
            'sort_order' => 20,
        ]);

        DB::table('site_pages')->where('slug', 'youtube')->update([
            'nav_label' => 'YouTube',
            'show_in_header' => true,
            'show_in_footer' => true,
            'sort_order' => 30,
        ]);
    }

    public function down(): void
    {
        Schema::table('site_pages', function (Blueprint $table): void {
            $table->dropColumn(['nav_label', 'show_in_header', 'show_in_footer', 'sort_order']);
        });
    }
};
