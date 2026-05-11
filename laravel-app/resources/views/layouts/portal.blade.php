<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>@yield('title', 'Estudante de TI')</title>
    <meta name="description" content="@yield('meta_description', 'Portal com artigos e publicacoes sobre tecnologia, carreira e desenvolvimento.')">
    <link rel="canonical" href="@yield('canonical', url()->current())">
    <meta property="og:type" content="@yield('og_type', 'website')">
    <meta property="og:title" content="@yield('og_title', trim($__env->yieldContent('title', 'Estudante de TI')))">
    <meta property="og:description" content="@yield('og_description', trim($__env->yieldContent('meta_description', 'Portal com artigos e publicacoes sobre tecnologia, carreira e desenvolvimento.')))">
    <meta property="og:url" content="@yield('og_url', url()->current())">
    <meta property="og:site_name" content="Estudante de TI">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="@yield('og_title', trim($__env->yieldContent('title', 'Estudante de TI')))">
    <meta name="twitter:description" content="@yield('og_description', trim($__env->yieldContent('meta_description', 'Portal com artigos e publicacoes sobre tecnologia, carreira e desenvolvimento.')))">
    <style>
        :root {
            --paper: #f5efe5;
            --ink: #171411;
            --muted: #635b53;
            --accent: #b85c38;
            --accent-strong: #84381d;
            --line: rgba(23, 20, 17, 0.12);
            --card: rgba(255, 252, 246, 0.84);
            --shadow: 0 26px 60px rgba(50, 34, 24, 0.16);
        }

        * { box-sizing: border-box; margin: 0; padding: 0; }

        body {
            min-height: 100vh;
            color: var(--ink);
            background:
                radial-gradient(circle at top left, rgba(184, 92, 56, 0.2), transparent 28%),
                radial-gradient(circle at right center, rgba(52, 93, 78, 0.12), transparent 24%),
                linear-gradient(180deg, #efe2ce 0%, var(--paper) 42%, #f6f0e7 100%);
            font-family: "Trebuchet MS", "Segoe UI", sans-serif;
            -webkit-font-smoothing: antialiased;
        }

        a { color: inherit; text-decoration: none; }

        .page {
            width: min(1200px, calc(100% - 32px));
            margin: 0 auto;
            padding: 18px 0 48px;
            display: grid;
            gap: 24px;
        }

        .topbar,
        .hero,
        .section,
        .empty,
        .side-card,
        .article-card,
        .story {
            border: 1px solid var(--line);
            border-radius: 28px;
            background: var(--card);
            box-shadow: var(--shadow);
            backdrop-filter: blur(10px);
        }

        .topbar {
            padding: 14px 18px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 16px;
        }

        .brand {
            display: flex;
            align-items: center;
            gap: 12px;
        }

        .brand-mark {
            width: 42px;
            height: 42px;
            border-radius: 14px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            color: #fff8f0;
            background: linear-gradient(135deg, var(--accent), var(--accent-strong));
            font-weight: 700;
        }

        .brand-copy strong,
        h1, h2, h3 {
            font-family: Georgia, "Times New Roman", serif;
        }

        .brand-copy small,
        .nav a,
        .meta,
        .copy,
        .footer-copy,
        .pagination-info {
            color: var(--muted);
        }

        .nav {
            display: flex;
            flex-wrap: wrap;
            gap: 10px;
        }

        .search-form {
            display: flex;
            flex-wrap: wrap;
            gap: 10px;
            align-items: center;
        }

        .search-input {
            flex: 1 1 280px;
            min-width: 0;
            border: 1px solid var(--line);
            border-radius: 999px;
            background: rgba(255, 255, 255, 0.78);
            padding: 12px 16px;
            color: var(--ink);
            outline: none;
        }

        .nav a,
        .button,
        .button-outline,
        .pagination a,
        .pagination span {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            padding: 12px 16px;
            border-radius: 999px;
            transition: transform 180ms ease, opacity 180ms ease;
        }

        .nav a:hover,
        .button:hover,
        .button-outline:hover,
        .article-card:hover,
        .story:hover,
        .pagination a:hover {
            transform: translateY(-1px);
        }

        .button {
            background: linear-gradient(135deg, var(--accent), var(--accent-strong));
            color: #fff8ef;
        }

        .button-outline,
        .nav a,
        .pagination a,
        .pagination span {
            border: 1px solid var(--line);
            background: rgba(255, 255, 255, 0.72);
        }

        .pagination {
            align-items: center;
            gap: 10px;
        }

        .pagination a,
        .pagination span {
            min-width: 48px;
            padding: 11px 15px;
        }

        .pagination .active {
            background: linear-gradient(135deg, var(--accent), var(--accent-strong));
            color: #fff8ef;
            border-color: transparent;
        }

        .share-bar {
            display: flex;
            flex-wrap: wrap;
            gap: 10px;
        }

        .share-link {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            padding: 11px 15px;
            border-radius: 999px;
            border: 1px solid var(--line);
            background: rgba(255, 255, 255, 0.75);
            color: var(--muted);
        }

        .hero {
            padding: 36px;
            display: grid;
            gap: 18px;
            overflow: hidden;
            position: relative;
        }

        .hero::after {
            content: "";
            position: absolute;
            width: 240px;
            height: 240px;
            right: -40px;
            bottom: -60px;
            background: radial-gradient(circle, rgba(184, 92, 56, 0.18), transparent 64%);
        }

        .eyebrow {
            display: inline-flex;
            width: fit-content;
            padding: 8px 12px;
            border: 1px solid rgba(184, 92, 56, 0.22);
            border-radius: 999px;
            background: rgba(255, 255, 255, 0.55);
            color: var(--accent-strong);
            text-transform: uppercase;
            letter-spacing: 0.08em;
            font-size: 0.78rem;
        }

        .title {
            max-width: 10ch;
            font-size: clamp(3rem, 6vw, 5.8rem);
            line-height: 0.92;
            letter-spacing: -0.05em;
        }

        .copy {
            line-height: 1.8;
            font-size: 1rem;
        }

        .hero-actions,
        .hero-stats,
        .cards,
        .story-list,
        .footer-links,
        .pagination {
            display: flex;
            flex-wrap: wrap;
            gap: 12px;
        }

        .stat {
            min-width: 170px;
            padding: 14px 16px;
            border: 1px solid var(--line);
            border-radius: 20px;
            background: rgba(255, 255, 255, 0.62);
        }

        .stat span {
            display: block;
            margin-bottom: 6px;
            color: var(--muted);
            font-size: 0.8rem;
            text-transform: uppercase;
            letter-spacing: 0.08em;
        }

        .stat strong {
            font-size: 1.6rem;
            font-family: Georgia, "Times New Roman", serif;
        }

        .grid {
            display: grid;
            grid-template-columns: minmax(0, 1.15fr) minmax(300px, 0.85fr);
            gap: 24px;
        }

        .section,
        .side-card {
            padding: 24px;
            display: grid;
            gap: 18px;
        }

        .section-head {
            display: flex;
            justify-content: space-between;
            gap: 16px;
            align-items: end;
        }

        .featured {
            padding: 24px;
            border: 1px solid var(--line);
            border-radius: 24px;
            background: rgba(255, 255, 255, 0.72);
            display: grid;
            gap: 14px;
        }

        .featured h2 {
            font-size: clamp(2rem, 3vw, 3rem);
            line-height: 1;
        }

        .meta {
            display: flex;
            flex-wrap: wrap;
            gap: 8px 14px;
            font-size: 0.88rem;
        }

        .cards,
        .story-list {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 16px;
        }

        .article-card,
        .story {
            padding: 20px;
            display: grid;
            gap: 12px;
            transition: transform 180ms ease, border-color 180ms ease;
        }

        .article-card:hover,
        .story:hover {
            border-color: rgba(184, 92, 56, 0.35);
        }

        .story h3,
        .article-card h3 {
            font-size: 1.45rem;
            line-height: 1.05;
        }

        .sidebar {
            display: grid;
            gap: 24px;
        }

        .sidebar ul {
            display: grid;
            gap: 10px;
            padding-left: 18px;
            color: var(--muted);
        }

        .empty {
            padding: 40px 28px;
            text-align: center;
            display: grid;
            gap: 14px;
        }

        .footer {
            padding: 20px 24px;
            display: flex;
            justify-content: space-between;
            gap: 16px;
            align-items: center;
            border: 1px solid var(--line);
            border-radius: 26px;
            background: rgba(255, 255, 255, 0.72);
        }

        .article-shell {
            display: grid;
            gap: 24px;
        }

        .article-main {
            padding: 32px;
            display: grid;
            gap: 18px;
        }

        .article-main h1 {
            font-size: clamp(2.5rem, 5vw, 4.6rem);
            line-height: 0.94;
            letter-spacing: -0.04em;
        }

        .article-body {
            color: #2e2822;
            line-height: 1.9;
            white-space: pre-wrap;
            font-size: 1.02rem;
        }

        @media (max-width: 960px) {
            .grid,
            .cards,
            .story-list {
                grid-template-columns: 1fr;
            }

            .footer,
            .topbar {
                display: grid;
            }
        }

        @media (max-width: 640px) {
            .page {
                width: min(100% - 16px, 1200px);
                padding-top: 14px;
            }

            .topbar,
            .hero,
            .section,
            .side-card,
            .empty,
            .article-main,
            .footer {
                padding: 18px;
            }

            .section-head,
            .meta {
                display: grid;
            }

            .title {
                max-width: none;
            }
        }
    </style>
</head>
<body>
    <main class="page">
        <header class="topbar">
            <a class="brand" href="{{ route('home') }}">
                <span class="brand-mark">ETI</span>
                <span class="brand-copy">
                    <strong>Estudante de TI</strong><br>
                    <small>Artigos, guias e publicacoes da comunidade</small>
                </span>
            </a>

            <nav class="nav">
                <a href="{{ route('home') }}">Inicio</a>
                <a href="{{ url('/api/articles') }}">API</a>
                <a href="{{ url('/app/login') }}">Painel</a>
            </nav>
        </header>

        @yield('content')

        <footer class="footer">
            <div class="footer-copy">
                Conteudo publicado em {{ now()->format('Y') }} no portal Estudante de TI.
            </div>
            <div class="footer-links">
                <a class="button-outline" href="{{ route('home') }}">Home</a>
                <a class="button-outline" href="{{ url('/api/articles') }}">API publica</a>
                <a class="button" href="{{ url('/app/login') }}">Entrar no painel</a>
            </div>
        </footer>
    </main>
</body>
</html>
