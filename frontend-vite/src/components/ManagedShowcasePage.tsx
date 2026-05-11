import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { Link, useLocation } from "react-router-dom";
import styles from "./ShowcasePage.module.css";
import channelLogo from "../assets/channel-logo.svg";
import { AccessibilityToolbar } from "./AccessibilityToolbar";
import { apiRequest, buildSitePagePath, getErrorMessage } from "../lib/api";
import type { SitePage } from "../lib/api";
import { trackPageView } from "../lib/analytics";
import { updateDocumentSeo } from "../lib/seo";
import { useFontScale } from "../lib/useFontScale";
import { useHighContrast } from "../lib/useHighContrast";

const CHANNEL_URL = "https://www.youtube.com/@umestudantedeti9072";

type ManagedShowcasePageProps = {
  slug: string;
  eyebrow: string;
};

function applyPageMeta(page: SitePage) {
  if (typeof document === "undefined") {
    return;
  }

  updateDocumentSeo({
    title: page.title ? `${page.title} | Estudante de TI` : "Estudante de TI",
    description: page.meta_description || `Conheca a pagina ${page.title || page.name} no Estudante de TI.`,
    path: buildSitePagePath(page.slug),
    type: "website",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: page.title || page.name,
      description: page.meta_description || `Conheca a pagina ${page.title || page.name} no Estudante de TI.`,
      url: typeof window !== "undefined" ? new URL(buildSitePagePath(page.slug), window.location.origin).toString() : buildSitePagePath(page.slug),
    },
  });
}

export function ManagedShowcasePage({ slug, eyebrow }: ManagedShowcasePageProps) {
  const location = useLocation();
  const [page, setPage] = useState<SitePage | null>(null);
  const [navigationPages, setNavigationPages] = useState<SitePage[]>([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { isHighContrast, toggleHighContrast } = useHighContrast();
  const { fontScale, increaseFont, decreaseFont, resetFont, canIncreaseFont, canDecreaseFont, isDefaultFont } = useFontScale();

  useEffect(() => {
    let active = true;

    async function loadPage() {
      try {
        setIsLoading(true);
        const [data, navData] = await Promise.all([
          apiRequest<SitePage>(`/site-pages/${slug}`),
          apiRequest<SitePage[]>("/site-pages/navigation"),
        ]);

        if (!active) {
          return;
        }

        setPage(data);
        setNavigationPages(navData);
        setErrorMessage("");
        applyPageMeta(data);
      } catch (error) {
        if (active) {
          setErrorMessage(getErrorMessage(error));
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadPage();

    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!page) {
      return;
    }

    void trackPageView({
      pageType: "site_page",
      pageKey: page.slug,
      pageTitle: page.title,
      path: buildSitePagePath(page.slug),
    });
  }, [page]);

  const pageStyle = { "--app-font-scale": `${fontScale}rem` } as CSSProperties;

  return (
    <main className={styles.page} data-contrast={isHighContrast ? "high" : "default"} style={pageStyle}>
      <a className="skip-link" href="#conteudo-principal">Pular para o conteudo</a>
      <div className={styles.shell}>
        <header className={styles.header}>
          <Link className={styles.brand} to="/">
            <span className={styles.brandIcon}>
              <img alt="Logo do canal umestudantedeti" src={channelLogo} />
            </span>
            <span className={styles.brandBlock}>
              <strong className={styles.brandTitle}>estudantedeti</strong>
              <span className={styles.brandSubtitle}>Artigos de tecnologia, infraestrutura e carreira</span>
            </span>
          </Link>

          <button
            aria-controls="showcase-navigation"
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
            id="showcase-navigation"
            aria-label="Navegacao principal"
          >
            {navigationPages.filter((item) => item.show_in_header).map((item) => (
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
            <Link aria-current={location.pathname === "/contato" ? "page" : undefined} className={styles.navLink} onClick={() => setIsMobileMenuOpen(false)} to="/contato">Contato</Link>
            <a className={styles.navLink} href={CHANNEL_URL} onClick={() => setIsMobileMenuOpen(false)} target="_blank" rel="noreferrer">Canal</a>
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
        </header>

        <section className={styles.hero}>
          <div className={styles.heroCopy}>
            <span className={styles.eyebrow}>{eyebrow}</span>
            <h1 className={styles.title}>{page?.title ?? "Carregando página..."}</h1>
            
          </div>

          
        </section>

        <section className={styles.content} id="conteudo-principal" tabIndex={-1}>
          {isLoading ? (
            <div className={styles.managedPageCard}>
              <p className={styles.cardText} role="status" aria-live="polite">Carregando conteúdo da página...</p>
            </div>
          ) : null}

          {errorMessage ? (
            <div className={styles.managedPageCard}>
              <p className={styles.cardText} role="alert">{errorMessage}</p>
            </div>
          ) : null}

          {page ? (
            <div className={styles.managedPageCard} data-site-page-slug={page.slug}>
              {page.custom_css ? <style>{page.custom_css}</style> : null}
              <div className={styles.managedHtml} dangerouslySetInnerHTML={{ __html: page.content_html }} />
            </div>
          ) : null}
        </section>

        <footer aria-label="Rodape do portal" className={styles.footer}>
         
          <div className={styles.nav}>
            {navigationPages.filter((item) => item.show_in_footer).map((item) => (
              <Link className={styles.ghostButton} key={item.id} to={buildSitePagePath(item.slug)}>
                {item.nav_label}
              </Link>
            ))}
            <Link className={styles.ghostButton} to="/contato">Contato</Link>
            <Link className={styles.ghostButton} to="/app/login">Painel</Link>
          </div>
        </footer>
      </div>
    </main>
  );
}
