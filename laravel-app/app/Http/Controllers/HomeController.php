<?php

namespace App\Http\Controllers;

use App\Models\Article;
use Illuminate\Contracts\View\View;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class HomeController extends Controller
{
    public function index(Request $request): View
    {
        $search = trim((string) $request->string('q'));

        $featuredArticle = Article::query()
            ->with('author:id,name,email')
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($subQuery) use ($search): void {
                    $subQuery
                        ->where('title', 'like', "%{$search}%")
                        ->orWhere('content', 'like', "%{$search}%");
                });
            })
            ->latest()
            ->first();

        $articles = Article::query()
            ->with('author:id,name,email')
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($subQuery) use ($search): void {
                    $subQuery
                        ->where('title', 'like', "%{$search}%")
                        ->orWhere('content', 'like', "%{$search}%");
                });
            })
            ->when($featuredArticle, fn ($query) => $query->whereKeyNot($featuredArticle->id))
            ->latest()
            ->paginate(6)
            ->withQueryString();

        $trendingArticles = Article::query()
            ->with('author:id,name,email')
            ->when($featuredArticle, fn ($query) => $query->whereKeyNot($featuredArticle->id))
            ->latest()
            ->limit(5)
            ->get();

        return view('home', [
            'featuredArticle' => $featuredArticle,
            'articles' => $articles,
            'trendingArticles' => $trendingArticles,
            'search' => $search,
        ]);
    }

    public function show(Article $article, ?string $slug = null): View|RedirectResponse
    {
        $expectedSlug = Str::slug($article->title);

        if ($slug !== $expectedSlug) {
            return redirect()->route('articles.show', [
                'article' => $article,
                'slug' => $expectedSlug,
            ]);
        }

        $article->load('author:id,name,email');

        $relatedArticles = Article::query()
            ->with('author:id,name,email')
            ->whereKeyNot($article->id)
            ->latest()
            ->limit(4)
            ->get();

        return view('article', [
            'article' => $article,
            'relatedArticles' => $relatedArticles,
            'articleSlug' => $expectedSlug,
        ]);
    }
}
