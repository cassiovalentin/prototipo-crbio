<?php

use App\Models\Article;
use App\Models\SitePage;
use Illuminate\Support\Facades\Route;

Route::get('/robots.txt', function () {
    $content = implode("\n", [
        'User-agent: *',
        'Allow: /',
        'Sitemap: '.url('/sitemap.xml'),
        '',
    ]);

    return response($content, 200, [
        'Content-Type' => 'text/plain; charset=UTF-8',
    ]);
});

Route::get('/sitemap.xml', function () {
    $pages = SitePage::query()
        ->where('is_published', true)
        ->get(['slug', 'updated_at']);

    $articles = Article::query()
        ->latest('updated_at')
        ->get(['id', 'title', 'updated_at']);

    $urls = collect([
        [
            'loc' => url('/'),
            'lastmod' => optional($pages->firstWhere('slug', 'home')?->updated_at)->toAtomString(),
        ],
        [
            'loc' => url('/sobre'),
            'lastmod' => optional($pages->firstWhere('slug', 'sobre')?->updated_at)->toAtomString(),
        ],
        [
            'loc' => url('/youtube'),
            'lastmod' => optional($pages->firstWhere('slug', 'youtube')?->updated_at)->toAtomString(),
        ],
        [
            'loc' => url('/contato'),
            'lastmod' => now()->toAtomString(),
        ],
    ])
        ->merge(
            $pages
                ->reject(fn (SitePage $page) => in_array($page->slug, ['home', 'sobre', 'youtube'], true))
                ->map(fn (SitePage $page) => [
                    'loc' => url("/paginas/{$page->slug}"),
                    'lastmod' => optional($page->updated_at)->toAtomString(),
                ])
        )
        ->merge(
            $articles->map(fn (Article $article) => [
                'loc' => url("/artigos/{$article->id}/".\Illuminate\Support\Str::slug($article->title)),
                'lastmod' => optional($article->updated_at)->toAtomString(),
            ])
        )
        ->unique('loc')
        ->values();

    $xml = view('sitemap', ['urls' => $urls]);

    return response($xml, 200, [
        'Content-Type' => 'application/xml; charset=UTF-8',
    ]);
});

Route::view('/', 'spa')->name('spa.home');
Route::view('/sobre', 'spa')->name('spa.about');
Route::view('/youtube', 'spa')->name('spa.youtube');
Route::view('/contato', 'spa')->name('spa.contact');
Route::view('/paginas/{slug}', 'spa')->name('spa.page');
Route::view('/artigos/{id}/{slug?}', 'spa')->name('spa.article');
Route::view('/app/login', 'spa')->name('spa.login');
Route::view('/app/dashboard', 'spa')->name('spa.dashboard');
Route::redirect('/login', '/app/login');
Route::redirect('/dashboard', '/app/dashboard');
