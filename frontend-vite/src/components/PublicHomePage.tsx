import { useEffect, useMemo, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import styles from "./PublicPortal.module.css";
import channelLogo from "../assets/channel-logo.svg";
import { AccessibilityToolbar } from "./AccessibilityToolbar";
import { apiRequest, buildSitePagePath, formatDate, getErrorMessage, slugify } from "../lib/api";
import type { Article, SitePage } from "../lib/api";
import { trackPageView } from "../lib/analytics";
import { updateDocumentSeo } from "../lib/seo";
import { useFontScale } from "../lib/useFontScale";
import { useHighContrast } from "../lib/useHighContrast";
import { getStoredToken } from "../lib/session";

function getArticleTag(article: Article) {
  const haystack = `${article.title} ${article.content}`.toLowerCase();

  if (haystack.includes("react") || haystack.includes("front") || haystack.includes("vite")) {
    return { label: "Frontend", tone: "frontend" };
  }

  if (haystack.includes("rede") || haystack.includes("servidor") || haystack.includes("infra")) {
    return { label: "Infraestrutura", tone: "infra" };
  }

  if (haystack.includes("carreira") || haystack.includes("roadmap") || haystack.includes("estudo")) {
    return { label: "Carreira", tone: "career" };
  }

  return { label: "Tecnologia", tone: "tech" };
}

export function PublicHomePage() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [articles, setArticles] = useState<Article[]>([]);
  const [navigationPages, setNavigationPages] = useState<SitePage[]>([]);
  const [sitePage, setSitePage] = useState<SitePage | null>(null);
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingPage, setIsLoadingPage] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const hasSession = Boolean(getStoredToken());
  const { isHighContrast, toggleHighContrast } = useHighContrast();
  const { fontScale, increaseFont, decreaseFont, resetFont, canIncreaseFont, canDecreaseFont, isDefaultFont } = useFontScale();

  useEffect(() => {
    let active = true;

    async function loadContent() {
      try {
        setIsLoading(true);
        setIsLoadingPage(true);

        const [articleData, pageData, navData] = await Promise.all([
          apiRequest<Article[]>("/articles"),
          apiRequest<SitePage>("/site-pages/home"),
          apiRequest<SitePage[]>("/site-pages/navigation"),
        ]);

        if (!active) {
          return;
        }

        setArticles(articleData);
        setSitePage(pageData);
        setNavigationPages(navData);
        setErrorMessage("");
        updateDocumentSeo({
          title: pageData.title ? `${pageData.title} | Estudante de TI` : "Estudante de TI",
          description: pageData.meta_description || "Artigos, resumos e guias para estudar tecnologia com linguagem direta.",
          path: "/",
          type: "website",
          jsonLd: {
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: "Estudante de TI",
            url: typeof window !== "undefined" ? window.location.origin : "",
            description: pageData.meta_description || "Artigos, resumos e guias para estudar tecnologia com linguagem direta.",
          },
        });
      } catch (error) {
        if (active) {
          setErrorMessage(getErrorMessage(error));
        }
      } finally {
        if (active) {
          setIsLoading(false);
          setIsLoadingPage(false);
        }
      }
    }

    void loadContent();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!sitePage) {
      return;
    }

    void trackPageView({
      pageType: "home",
      pageKey: "home",
      pageTitle: sitePage.title,
      path: "/",
    });
  }, [sitePage]);

  const filteredArticles = useMemo(() => {
    const term = query.trim().toLowerCase();

    if (!term) {
      return articles;
    }

    return articles.filter((article) =>
      `${article.title} ${article.content} ${article.author?.name ?? ""}`.toLowerCase().includes(term),
    );
  }, [articles, query]);

  const featuredArticle = filteredArticles[0] ?? null;
  const sideArticles = filteredArticles.slice(1, 3);
  const gridArticles = filteredArticles.slice(3);
  const pageStyle = { "--app-font-scale": `${fontScale}rem` } as CSSProperties;

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const term = query.trim();
    setSearchParams(term ? { q: term } : {});
  }

  return (
    <div
      className={styles.page}
      data-contrast={isHighContrast ? "high" : "default"}
      style={pageStyle}
    >
      <a className="skip-link" href="#conteudo-principal">Pular para o conteúdo</a>
      <div className={styles.shell}>
        <header className={styles.header}>
          <div className={styles.headerInner}>
            <Link className={styles.brand} to="/">
              <span className={styles.brandIcon}>
                <img alt="Logo do canal umestudantedeti" src={channelLogo} />
              </span>
              <span className={styles.brandBlock}>
                <strong className={styles.brandTitle}>estudantedeti</strong>
                <span className={styles.brandSubtitle}>Tecnologia, infraestrutura e carreira em linguagem direta</span>
              </span>
            </Link>

            <button
              aria-controls="public-home-navigation"
              aria-expanded={isMobileMenuOpen}
              aria-label={isMobileMenuOpen ? "Fechar menu principal" : "Abrir menu principal"}
              className={styles.menuToggle}
              onClick={() => setIsMobileMenuOpen((current) => !current)}
              type="button"
            >
              <span className={styles.menuIcon} aria-hidden="true" />
            </button>

            <nav
              className={`${styles.nav} ${isMobileMenuOpen ? styles.navOpen : ""}`}
              id="public-home-navigation"
              aria-label="Navegação principal"
            >
              {navigationPages
                .filter((item) => item.show_in_header)
                .map((item) => (
                  <Link
                    aria-current={location.pathname === buildSitePagePath(item.slug) ? "page" : undefined}
                    className={styles.navLink}
                    key={item.id}
                    onClick={() => setIsMobileMenuOpen(false)}
                    to={buildSitePagePath(item.slug)}
                  >
                    {item.nav_label}
                  </Link>
                ))}
              <Link aria-current={location.pathname === "/contato" ? "page" : undefined} className={styles.navLink} onClick={() => setIsMobileMenuOpen(false)} to="/contato">
                Contato
              </Link>
            </nav>

            <AccessibilityToolbar
              isHighContrast={isHighContrast}
              onToggleContrast={toggleHighContrast}
              onIncreaseFont={increaseFont}
              onDecreaseFont={decreaseFont}
              onResetFont={resetFont}
              canIncreaseFont={canIncreaseFont}
              canDecreaseFont={canDecreaseFont}
              isDefaultFont={isDefaultFont}
            />
          </div>
        </header>

        <main id="conteudo-principal" tabIndex={-1}>
        <section className={styles.hero} aria-labelledby="home-hero-title">
          <div className={styles.heroCopy}>
            <span className={styles.eyebrow}>estudantedeti</span>
            <h1 className={styles.heroTitle} id="home-hero-title">
              {sitePage?.title ?? "Tecnologia sem enrolacao."}
            </h1>
            <p className={styles.heroText}>
              {sitePage?.meta_description ??
                "Guias, resumos e artigos para quem estuda tecnologia, trabalha com TI ou so quer entender melhor o que esta mudando."}
            </p>

            <form aria-label="Busca no portal" className={styles.searchForm} onSubmit={handleSearchSubmit} role="search">
              <input
                aria-label="Buscar artigos"
                id="home-search"
                className={styles.searchInput}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar por assunto, titulo ou autor"
                value={query}
              />
              <button className={styles.searchButton} type="submit">
                Buscar
              </button>
            </form>

            <div className={styles.heroActions}>
              <a className={styles.primaryAction} href="#artigos">
                Ler agora
              </a>
              <Link className={styles.secondaryAction} to={buildSitePagePath("youtube")}>
                Ir para o YouTube
              </Link>
            </div>
          </div>

          <div aria-labelledby="home-quick-summary" className={styles.heroPanel} role="group">
            <span className={styles.panelLabel} id="home-quick-summary">Visao rapida</span>
            <div className={styles.heroMetrics}>
              <div className={styles.metricCard}>
                <span className={styles.metricLabel}>Artigos</span>
                <strong className={styles.metricValue}>{articles.length}</strong>
              </div>
              <div className={styles.metricCard}>
                <span className={styles.metricLabel}>Busca</span>
                <strong className={styles.metricValue}>{query.trim() ? "Filtrada" : "Aberta"}</strong>
              </div>
              <div className={styles.metricCard}>
                <span className={styles.metricLabel}>Acesso</span>
                <strong className={styles.metricValue}>{hasSession ? "Admin" : "Publico"}</strong>
              </div>
            </div>
          </div>
        </section>

        {sitePage ? (
          <section className={styles.managedSection}>
            <div className={styles.managedCanvas} data-site-page-slug={sitePage.slug}>
              {sitePage.custom_css ? <style>{sitePage.custom_css}</style> : null}
              <div className={styles.managedHtml} dangerouslySetInnerHTML={{ __html: sitePage.content_html }} />
            </div>
          </section>
        ) : isLoadingPage ? (
          <section className={styles.managedSection}>
            <div className={styles.managedCanvas}>
              <p className={styles.sectionText}>Carregando a capa do portal...</p>
            </div>
          </section>
        ) : null}

        <section className={styles.contentArea}>
          <div className={styles.mainColumn}>
            <div className={styles.sectionHeader}>
              <div>
                <span className={styles.eyebrow}>Publicacoes</span>
                <h2 className={styles.sectionTitle} id="artigos">Leituras para continuar explorando</h2>
              </div>
              <span className={styles.pageBadge} aria-live="polite">
                {isLoading ? "Carregando..." : `${filteredArticles.length} artigo(s)`}
              </span>
            </div>

            {featuredArticle ? (
              <Link
                className={styles.featuredCard}
                to={`/artigos/${featuredArticle.id}/${slugify(featuredArticle.title)}`}
              >
                {featuredArticle.image_url ? (
                  <img alt={featuredArticle.title} className={styles.featuredImage} src={featuredArticle.image_url} />
                ) : null}
                <div className={styles.featuredHeader}>
                  <span className={`${styles.tag} ${styles[`tag${getArticleTag(featuredArticle).tone}`]}`}>
                    {getArticleTag(featuredArticle).label}
                  </span>
                  <span className={styles.featuredDate}>{formatDate(featuredArticle.created_at)}</span>
                </div>
                <h3 className={styles.featuredTitle}>{featuredArticle.title}</h3>
                <p className={styles.featuredText}>
                  {featuredArticle.content.slice(0, 260)}
                  {featuredArticle.content.length > 260 ? "..." : ""}
                </p>
                <div className={styles.featuredFooter}>
                  <span className={styles.authorLine}>{featuredArticle.author?.name ?? "Equipe editorial"}</span>
                  <span className={styles.cardCta}>Ler materia completa</span>
                </div>
              </Link>
            ) : (
              <div className={styles.infoCard} role="status" aria-live="polite">
                <span className={styles.eyebrow}>Busca</span>
                <h3 className={styles.sectionTitle}>Nada apareceu por aqui.</h3>
                <p className={styles.sectionText}>
                  Tente outro termo ou volte mais tarde para ver as proximas publicacoes.
                </p>
              </div>
            )}

            {gridArticles.length > 0 ? (
              <div className={styles.articleGrid}>
                {gridArticles.map((article) => {
                  const tag = getArticleTag(article);

                  return (
                    <Link className={styles.articleCard} key={article.id} to={`/artigos/${article.id}/${slugify(article.title)}`}>
                      {article.image_url ? <img alt={article.title} className={styles.cardImage} src={article.image_url} /> : null}
                      <div className={styles.cardTopline}>
                        <span className={`${styles.tag} ${styles[`tag${tag.tone}`]}`}>{tag.label}</span>
                        <span className={styles.cardDate}>{formatDate(article.created_at)}</span>
                      </div>
                      <h3 className={styles.cardTitle}>{article.title}</h3>
                      <p className={styles.cardText}>
                        {article.content.slice(0, 170)}
                        {article.content.length > 170 ? "..." : ""}
                      </p>
                      <div className={styles.cardBottom}>
                        <span className={styles.authorLine}>{article.author?.name ?? "Equipe editorial"}</span>
                        <span className={styles.cardCta}>Ler artigo</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : null}

            {errorMessage ? (
              <div className={styles.infoCard} role="alert">
                <span className={styles.eyebrow}>Erro</span>
                <p className={styles.sectionText}>{errorMessage}</p>
              </div>
            ) : null}
          </div>

          <div className={styles.sideColumn}>
            {sideArticles.length > 0 ? (
              <div className={styles.sideSpotlightStack}>
                {sideArticles.map((article) => {
                  const tag = getArticleTag(article);

                  return (
                    <Link className={styles.spotlightCard} key={article.id} to={`/artigos/${article.id}/${slugify(article.title)}`}>
                      {article.image_url ? <img alt={article.title} className={styles.spotlightImage} src={article.image_url} /> : null}
                      <div className={styles.cardTopline}>
                        <span className={`${styles.tag} ${styles[`tag${tag.tone}`]}`}>{tag.label}</span>
                        <span className={styles.spotlightDate}>{formatDate(article.created_at)}</span>
                      </div>
                      <h3 className={styles.spotlightTitle}>{article.title}</h3>
                      <p className={styles.spotlightText}>
                        {article.content.slice(0, 160)}
                        {article.content.length > 160 ? "..." : ""}
                      </p>
                      <span className={styles.cardCta}>Ler artigo</span>
                    </Link>
                  );
                })}
              </div>
            ) : null}

            <section className={styles.sideCard}>
              <span className={styles.eyebrow}>Explorar</span>
              <h3 className={styles.sideTitle}>Outros caminhos para seguir no portal.</h3>
              <div className={styles.sideList}>
                <Link className={styles.sideLink} to={buildSitePagePath("sobre")}>
                  <strong>Sobre</strong>
                  <span>Entenda a proposta do site e o recorte dos conteudos.</span>
                </Link>
                <Link className={styles.sideLink} to={buildSitePagePath("youtube")}>
                  <strong>YouTube</strong>
                  <span>Veja os videos e acompanhe os temas que tambem foram para o canal.</span>
                </Link>
                <Link className={styles.sideLink} to="/contato">
                  <strong>Contato</strong>
                  <span>Envie sugestoes, ideias de pauta ou propostas de parceria.</span>
                </Link>
              </div>
            </section>
          </div>
        </section>
        </main>

        <footer aria-label="Rodape do portal" className={styles.footer}>
          <div className={styles.footerBlock}>
            <strong className={styles.footerBrand}>estudantedeti</strong>
            <p className={styles.footerCopy}>Tecnologia explicada com clareza, sem exagero e sem enfeite.</p>
          </div>

          <div className={styles.footerNav}>
            {navigationPages
              .filter((item) => item.show_in_footer)
              .map((item) => (
                <Link className={styles.footerLink} key={item.id} to={buildSitePagePath(item.slug)}>
                  {item.nav_label}
                </Link>
              ))}
            <Link className={styles.footerLink} to="/contato">
              Contato
            </Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
