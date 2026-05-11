@extends('layouts.portal')

@section('title', 'Estudante de TI | Home')
@section('meta_description', $search !== '' ? "Resultados de busca para {$search} no portal Estudante de TI." : 'Portal com artigos publicados sobre tecnologia, desenvolvimento e carreira em TI.')
@section('canonical', route('home', $search !== '' ? ['q' => $search] : []))
@section('og_title', 'Estudante de TI | Home')
@section('og_description', $search !== '' ? "Resultados de busca para {$search} no portal Estudante de TI." : 'Portal com artigos publicados sobre tecnologia, desenvolvimento e carreira em TI.')
@section('og_url', route('home', $search !== '' ? ['q' => $search] : []))

@section('content')
    <section class="hero">
        <span class="eyebrow">Portal editorial</span>
        <h1 class="title">Conteudo publicado para quem quer evoluir em tecnologia.</h1>
        <p class="copy">
            Acompanhe os artigos mais recentes do portal, descubra leituras em destaque e
            acesse o painel editorial em <strong>/app</strong> para gerenciar novas publicacoes.
        </p>

        <div class="hero-actions">
            <a class="button" href="{{ url('/app/login') }}">Entrar no painel</a>
            <a class="button-outline" href="{{ url('/api/articles') }}">Ver API publica</a>
        </div>

        <form class="search-form" action="{{ route('home') }}" method="GET">
            <input
                class="search-input"
                type="search"
                name="q"
                value="{{ $search }}"
                placeholder="Buscar por titulo ou conteudo"
            >
            <button class="button" type="submit">Buscar</button>
            @if ($search !== '')
                <a class="button-outline" href="{{ route('home') }}">Limpar busca</a>
            @endif
        </form>

        <div class="hero-stats">
            <div class="stat">
                <span>Artigos publicados</span>
                <strong>{{ ($articles->total() ?? 0) + ($featuredArticle ? 1 : 0) }}</strong>
            </div>
            <div class="stat">
                <span>Destaque atual</span>
                <strong>{{ $featuredArticle ? 'Online' : 'Aguardando' }}</strong>
            </div>
            <div class="stat">
                <span>Painel editorial</span>
                <strong>/app</strong>
            </div>
        </div>
    </section>

    @if ($featuredArticle)
        <div class="grid">
            <section class="section">
                <div class="section-head">
                    <div>
                        <span class="eyebrow">Destaque</span>
                        <h2>Artigo em destaque</h2>
                        <p class="copy">O artigo mais recente ocupa a capa do portal.</p>
                    </div>
                </div>

                <article class="featured">
                    <h2>{{ $featuredArticle->title }}</h2>
                    <div class="meta">
                        <span>Autor: {{ $featuredArticle->author->name ?? 'Equipe editorial' }}</span>
                        <span>Publicado em {{ $featuredArticle->created_at?->format('d/m/Y H:i') }}</span>
                        <span>Atualizado em {{ $featuredArticle->updated_at?->format('d/m/Y H:i') }}</span>
                    </div>
                    <p class="copy">{{ \Illuminate\Support\Str::limit($featuredArticle->content, 380) }}</p>
                    <div>
                        <a class="button" href="{{ route('articles.show', ['article' => $featuredArticle, 'slug' => \Illuminate\Support\Str::slug($featuredArticle->title)]) }}">Ler artigo completo</a>
                    </div>
                </article>

                <div class="section-head">
                    <div>
                        <span class="eyebrow">Arquivo</span>
                        <h2>{{ $search !== '' ? 'Resultados da busca' : 'Mais publicacoes' }}</h2>
                        <p class="copy">
                            {{ $search !== '' ? "Buscando por: \"{$search}\"." : 'Lista paginada com os demais artigos publicados.' }}
                        </p>
                    </div>
                    <div class="pagination-info">
                        Pagina {{ $articles->currentPage() }} de {{ $articles->lastPage() }}
                    </div>
                </div>

                <div class="story-list">
                    @forelse ($articles as $article)
                        <a class="story" href="{{ route('articles.show', ['article' => $article, 'slug' => \Illuminate\Support\Str::slug($article->title)]) }}">
                            <h3>{{ $article->title }}</h3>
                            <div class="meta">
                                <span>{{ $article->author->name ?? 'Equipe editorial' }}</span>
                                <span>{{ $article->created_at?->format('d/m/Y') }}</span>
                            </div>
                            <p class="copy">{{ \Illuminate\Support\Str::limit($article->content, 220) }}</p>
                        </a>
                    @empty
                        <div class="empty">
                            <span class="eyebrow">Sem artigos extras</span>
                            <h2>A capa ja mostra o unico artigo publicado.</h2>
                        </div>
                    @endforelse
                </div>

                @if ($articles->hasPages())
                    <div class="pagination">
                        @if ($articles->onFirstPage())
                            <span>Pagina anterior</span>
                        @else
                            <a href="{{ $articles->previousPageUrl() }}">Pagina anterior</a>
                        @endif

                        @foreach ($articles->getUrlRange(1, $articles->lastPage()) as $page => $url)
                            @if ($page === $articles->currentPage())
                                <span class="active">{{ $page }}</span>
                            @else
                                <a href="{{ $url }}">{{ $page }}</a>
                            @endif
                        @endforeach

                        @if ($articles->hasMorePages())
                            <a href="{{ $articles->nextPageUrl() }}">Proxima pagina</a>
                        @else
                            <span>Proxima pagina</span>
                        @endif
                    </div>
                @endif
            </section>

            <aside class="sidebar">
                <section class="side-card">
                    <span class="eyebrow">Sobre o portal</span>
                    <h2>Uma vitrine para o seu conteudo.</h2>
                    <p class="copy">
                        Esta home publica organiza os artigos cadastrados no Laravel e administrados
                        pelo painel React em <strong>/app</strong>.
                    </p>
                </section>

                <section class="side-card">
                    <span class="eyebrow">Em alta</span>
                    <h2>Leituras recomendadas</h2>
                    <div class="cards">
                        @foreach ($trendingArticles as $article)
                            <a class="article-card" href="{{ route('articles.show', ['article' => $article, 'slug' => \Illuminate\Support\Str::slug($article->title)]) }}">
                                <h3>{{ $article->title }}</h3>
                                <div class="meta">
                                    <span>{{ $article->author->name ?? 'Equipe editorial' }}</span>
                                    <span>{{ $article->updated_at?->format('d/m/Y') }}</span>
                                </div>
                                <p class="copy">{{ \Illuminate\Support\Str::limit($article->content, 130) }}</p>
                            </a>
                        @endforeach
                    </div>
                </section>

                <section class="side-card">
                    <span class="eyebrow">Acesso rapido</span>
                    <ul>
                        <li><a href="{{ url('/app/login') }}">Login do painel</a></li>
                        <li><a href="{{ url('/app/register') }}">Cadastro de usuarios</a></li>
                        <li><a href="{{ url('/api/articles') }}">Endpoint publico de artigos</a></li>
                    </ul>
                </section>
            </aside>
        </div>
    @else
        <section class="empty">
            <span class="eyebrow">Sem artigos</span>
            <h2>Nenhum artigo publicado ainda.</h2>
            <p class="copy">
                Assim que voce publicar o primeiro artigo pelo painel em <strong>/app</strong>,
                ele aparecera automaticamente nesta home page.
            </p>
            <div class="hero-actions" style="justify-content: center;">
                <a class="button" href="{{ url('/app/login') }}">Publicar primeiro artigo</a>
            </div>
        </section>
    @endif
@endsection
