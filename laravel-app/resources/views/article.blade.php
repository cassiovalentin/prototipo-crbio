@extends('layouts.portal')

@section('title', $article->title . ' | Estudante de TI')
@section('meta_description', \Illuminate\Support\Str::limit($article->content, 160))
@section('canonical', route('articles.show', ['article' => $article, 'slug' => \Illuminate\Support\Str::slug($article->title)]))
@section('og_type', 'article')
@section('og_title', $article->title . ' | Estudante de TI')
@section('og_description', \Illuminate\Support\Str::limit($article->content, 160))
@section('og_url', route('articles.show', ['article' => $article, 'slug' => \Illuminate\Support\Str::slug($article->title)]))

@section('content')
    @php
        $articleUrl = route('articles.show', ['article' => $article, 'slug' => \Illuminate\Support\Str::slug($article->title)]);
        $shareText = rawurlencode($article->title . ' | Estudante de TI');
        $shareUrl = rawurlencode($articleUrl);
    @endphp

    <div class="article-shell">
        <article class="article-main">
            <span class="eyebrow">Artigo</span>
            <h1>{{ $article->title }}</h1>
            <div class="meta">
                <span>Autor: {{ $article->author->name ?? 'Equipe editorial' }}</span>
                <span>Publicado em {{ $article->created_at?->format('d/m/Y H:i') }}</span>
                <span>Atualizado em {{ $article->updated_at?->format('d/m/Y H:i') }}</span>
            </div>
            <p class="article-body">{{ $article->content }}</p>
            <div class="share-bar">
                <a class="share-link" href="https://www.linkedin.com/sharing/share-offsite/?url={{ $shareUrl }}" target="_blank" rel="noopener noreferrer">Compartilhar no LinkedIn</a>
                <a class="share-link" href="https://twitter.com/intent/tweet?text={{ $shareText }}&url={{ $shareUrl }}" target="_blank" rel="noopener noreferrer">Compartilhar no X</a>
                <a class="share-link" href="https://wa.me/?text={{ $shareText }}%20{{ $shareUrl }}" target="_blank" rel="noopener noreferrer">Compartilhar no WhatsApp</a>
            </div>
            <div class="hero-actions">
                <a class="button-outline" href="{{ route('home') }}">Voltar para a home</a>
                <a class="button" href="{{ url('/app/login') }}">Abrir painel</a>
            </div>
        </article>

        @if ($relatedArticles->isNotEmpty())
            <section class="section">
                <div class="section-head">
                    <div>
                        <span class="eyebrow">Continue lendo</span>
                        <h2>Outros artigos publicados</h2>
                    </div>
                </div>
                <div class="cards">
                    @foreach ($relatedArticles as $relatedArticle)
                        <a class="article-card" href="{{ route('articles.show', ['article' => $relatedArticle, 'slug' => \Illuminate\Support\Str::slug($relatedArticle->title)]) }}">
                            <h3>{{ $relatedArticle->title }}</h3>
                            <div class="meta">
                                <span>{{ $relatedArticle->author->name ?? 'Equipe editorial' }}</span>
                                <span>{{ $relatedArticle->created_at?->format('d/m/Y') }}</span>
                            </div>
                            <p class="copy">{{ \Illuminate\Support\Str::limit($relatedArticle->content, 170) }}</p>
                        </a>
                    @endforeach
                </div>
            </section>
        @endif
    </div>
@endsection
