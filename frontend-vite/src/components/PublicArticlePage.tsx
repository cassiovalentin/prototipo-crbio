import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import styles from "./PublicPortal.module.css";
import channelLogo from "../assets/channel-logo.svg";
import { AccessibilityToolbar } from "./AccessibilityToolbar";
import { apiRequest, formatDate, getErrorMessage, slugify } from "../lib/api";
import type { Article, Comment, User } from "../lib/api";
import { trackPageView } from "../lib/analytics";
import { containsSuspiciousPayload, createMathCaptcha, sanitizePlainText } from "../lib/inputSecurity";
import { plainTextExcerpt, updateDocumentSeo } from "../lib/seo";
import { useFontScale } from "../lib/useFontScale";
import { useHighContrast } from "../lib/useHighContrast";
import { getStoredToken } from "../lib/session";
import { clearSiteSession, getStoredSiteToken, getStoredSiteUser, persistSiteSession } from "../lib/siteSession";

const GOOGLE_SCRIPT_ID = "google-identity-service";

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

function getInitials(name?: string | null) {
  if (!name) {
    return "ET";
  }

  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function PublicArticlePage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { id, slug } = useParams();
  const [article, setArticle] = useState<Article | null>(null);
  const [relatedArticles, setRelatedArticles] = useState<Article[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentBody, setCommentBody] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isCommentsLoading, setIsCommentsLoading] = useState(true);
  const [isCommentSubmitting, setIsCommentSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [commentError, setCommentError] = useState("");
  const [commentMessage, setCommentMessage] = useState("");
  const [commentCaptcha, setCommentCaptcha] = useState(() => createMathCaptcha());
  const [commentCaptchaAnswer, setCommentCaptchaAnswer] = useState("");
  const [commentWebsite, setCommentWebsite] = useState("");
  const [commentStartedAt, setCommentStartedAt] = useState(() => Date.now());
  const [siteUser, setSiteUser] = useState<User | null>(() => getStoredSiteUser());
  const [siteToken, setSiteToken] = useState(() => getStoredSiteToken());
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isGoogleScriptReady, setIsGoogleScriptReady] = useState(false);
  const googleButtonRef = useRef<HTMLDivElement | null>(null);
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "";
  const hasDashboardSession = Boolean(getStoredToken());
  const { isHighContrast, toggleHighContrast } = useHighContrast();
  const { fontScale, increaseFont, decreaseFont, resetFont, canIncreaseFont, canDecreaseFont, isDefaultFont } = useFontScale();

  useEffect(() => {
    let active = true;

    async function loadArticle() {
      if (!id) {
        return;
      }

      try {
        setIsLoading(true);
        const [current, all] = await Promise.all([
          apiRequest<Article>(`/articles/${id}`),
          apiRequest<Article[]>("/articles"),
        ]);

        if (!active) {
          return;
        }

        const expectedSlug = slugify(current.title);
        if (slug !== expectedSlug) {
          navigate(`/artigos/${current.id}/${expectedSlug}`, { replace: true });
        }

        setArticle(current);
        setRelatedArticles(all.filter((item) => item.id !== current.id).slice(0, 3));
      } catch (error) {
        if (active) {
          setErrorMessage(error instanceof Error ? error.message : "Nao foi possivel carregar o artigo.");
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadArticle();

    return () => {
      active = false;
    };
  }, [id, navigate, slug]);

  useEffect(() => {
    let active = true;

    async function loadComments() {
      if (!id) {
        return;
      }

      try {
        setIsCommentsLoading(true);
        const response = await apiRequest<Comment[]>(`/articles/${id}/comments`);

        if (active) {
          setComments(response);
        }
      } catch (error) {
        if (active) {
          setCommentError(getErrorMessage(error));
        }
      } finally {
        if (active) {
          setIsCommentsLoading(false);
        }
      }
    }

    void loadComments();

    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (!article) {
      return;
    }

    const articlePath = `/artigos/${article.id}/${slugify(article.title)}`;
    const description = plainTextExcerpt(article.content, 170) || `Leia o artigo ${article.title} no Estudante de TI.`;

    updateDocumentSeo({
      title: `${article.title} | Estudante de TI`,
      description,
      path: articlePath,
      type: "article",
      imageUrl: article.image_url,
      author: article.author?.name ?? "Equipe editorial",
      publishedTime: article.created_at,
      modifiedTime: article.updated_at,
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: article.title,
        description,
        image: article.image_url ? [article.image_url] : undefined,
        datePublished: article.created_at,
        dateModified: article.updated_at,
        author: {
          "@type": "Person",
          name: article.author?.name ?? "Equipe editorial",
        },
        mainEntityOfPage: typeof window !== "undefined"
          ? new URL(articlePath, window.location.origin).toString()
          : articlePath,
        publisher: {
          "@type": "Organization",
          name: "Estudante de TI",
        },
      },
    });

    void trackPageView({
      pageType: "article",
      pageKey: String(article.id),
      pageTitle: article.title,
      path: articlePath,
    });
  }, [article]);

  useEffect(() => {
    if (siteUser || !googleClientId) {
      return;
    }

    let cancelled = false;

    async function loadGoogleScript() {
      if (!document.getElementById(GOOGLE_SCRIPT_ID)) {
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement("script");
          script.id = GOOGLE_SCRIPT_ID;
          script.src = "https://accounts.google.com/gsi/client";
          script.async = true;
          script.defer = true;
          script.onload = () => resolve();
          script.onerror = () => reject(new Error("Nao foi possivel carregar o Google Identity Services."));
          document.head.appendChild(script);
        });
      }

      if (!cancelled) {
        setIsGoogleScriptReady(true);
      }
    }

    void loadGoogleScript().catch((error: unknown) => {
      setCommentError(getErrorMessage(error));
    });

    return () => {
      cancelled = true;
    };
  }, [googleClientId, siteUser]);

  useEffect(() => {
    if (siteUser || !googleClientId || !isGoogleScriptReady || !googleButtonRef.current || !window.google?.accounts.id) {
      return;
    }

    try {
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async ({ credential }) => {
          try {
            const response = await apiRequest<{ message: string; token: string; user: User }>(
              "/google/login",
              {
                method: "POST",
                body: JSON.stringify({ credential }),
              },
            );

            persistSiteSession(response.user, response.token);
            setSiteUser(response.user);
            setSiteToken(response.token);
            setCommentMessage(response.message);
            setCommentError("");
          } catch (error) {
            setCommentError(getErrorMessage(error));
          }
        },
        ux_mode: "popup",
      });

      googleButtonRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(googleButtonRef.current, {
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "pill",
        width: 280,
        logo_alignment: "left",
      });
    } catch (error) {
      setCommentError(getErrorMessage(error));
    }
  }, [googleClientId, isGoogleScriptReady, siteUser]);

  const shareUrl = useMemo(() => {
    if (!article) {
      return "";
    }

    return `${window.location.origin}/artigos/${article.id}/${slugify(article.title)}`;
  }, [article]);

  async function handleCommentSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!id || !siteToken) {
      setCommentError("Entre com Google para comentar.");
      return;
    }

    const sanitizedBody = sanitizePlainText(commentBody);

    if (commentWebsite.trim() !== "") {
      setCommentError("Nao foi possivel validar o envio do comentario.");
      return;
    }

    if (Date.now() - commentStartedAt < 2500) {
      setCommentError("Aguarde alguns segundos antes de publicar o comentario.");
      return;
    }

    if (containsSuspiciousPayload(sanitizedBody)) {
      setCommentError("O comentario contem padroes bloqueados por seguranca. Revise e tente novamente.");
      return;
    }

    if (Number(commentCaptchaAnswer) !== commentCaptcha.answer) {
      setCommentError("Resolva corretamente a verificacao antirrobo.");
      setCommentCaptcha(createMathCaptcha());
      setCommentCaptchaAnswer("");
      return;
    }

    try {
      setIsCommentSubmitting(true);
      setCommentError("");
      setCommentMessage("");

      const response = await apiRequest<{ message: string; comment: Comment }>(
        `/articles/${id}/comments`,
        {
          method: "POST",
          body: JSON.stringify({
            body: sanitizedBody,
            website: "",
            form_started_at: commentStartedAt,
          }),
        },
        siteToken,
      );

      setComments((current) => [response.comment, ...current]);
      setCommentBody("");
      setCommentWebsite("");
      setCommentCaptcha(createMathCaptcha());
      setCommentCaptchaAnswer("");
      setCommentStartedAt(Date.now());
      setCommentMessage(response.message);
    } catch (error) {
      const message = getErrorMessage(error);

      if (message.toLowerCase().includes("unauthenticated")) {
        clearSiteSession();
        setSiteUser(null);
        setSiteToken("");
      }

      setCommentError(message);
    } finally {
      setIsCommentSubmitting(false);
    }
  }

  async function handleCommentLogout() {
    try {
      if (siteToken) {
        await apiRequest("/logout", { method: "POST" }, siteToken);
      }
    } catch {
      // Ignora erro remoto e limpa a sessao local.
    } finally {
      window.google?.accounts.id.disableAutoSelect();
      clearSiteSession();
      setSiteUser(null);
      setSiteToken("");
      setCommentMessage("");
    }
  }

  if (!id) {
    return <Navigate to="/" replace />;
  }

  if (isLoading) {
    return (
      <main className={styles.page}>
        <div className={styles.shell}>
          <section className={styles.infoState}>
            <div className={styles.infoCard} role="status" aria-live="polite">Carregando artigo...</div>
          </section>
        </div>
      </main>
    );
  }

  if (!article) {
    return (
      <main className={styles.page}>
        <div className={styles.shell}>
          <section className={styles.infoState}>
            <div className={styles.infoCard} role="alert">
              <span className={styles.eyebrow}>Erro</span>
              <h2 className={styles.sectionTitle}>Artigo nao encontrado.</h2>
              <p className={styles.sectionText}>{errorMessage || "O artigo solicitado nao esta disponivel."}</p>
              <Link className={styles.primaryAction} to="/">Voltar para a home</Link>
            </div>
          </section>
        </div>
      </main>
    );
  }

  const tag = getArticleTag(article);
  const shareText = encodeURIComponent(`${article.title} | estudantedeti`);
  const shareUrlEncoded = encodeURIComponent(shareUrl);
  const pageStyle = { "--app-font-scale": `${fontScale}rem` } as CSSProperties;

  return (
    <main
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
              aria-controls="public-article-navigation"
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
              id="public-article-navigation"
              aria-label="Navegação principal"
            >
              <Link aria-current={location.pathname === "/" ? "page" : undefined} className={styles.navLink} onClick={() => setIsMobileMenuOpen(false)} to="/">Inicio</Link>
              <Link aria-current={location.pathname === "/youtube" ? "page" : undefined} className={styles.navLink} onClick={() => setIsMobileMenuOpen(false)} to="/youtube">YouTube</Link>
              <Link aria-current={location.pathname === "/sobre" ? "page" : undefined} className={styles.navLink} onClick={() => setIsMobileMenuOpen(false)} to="/sobre">Sobre</Link>
              <Link aria-current={location.pathname === "/contato" ? "page" : undefined} className={styles.navLink} onClick={() => setIsMobileMenuOpen(false)} to="/contato">Contato</Link>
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

            <Link className={styles.headerButton} to={hasDashboardSession ? "/app/dashboard" : "/app/login"}>
              {hasDashboardSession ? "Abrir painel" : "Entrar"}
            </Link>
          </div>
        </header>

        <section className={styles.articleHero} aria-labelledby="article-title">
          <div className={styles.articleHeroMain}>
            {article.image_url ? <img alt={article.title} className={styles.articleCover} src={article.image_url} /> : null}
            <div className={styles.articleHeroTop}>
              <span className={`${styles.tag} ${styles[`tag${tag.tone}`]}`}>{tag.label}</span>
              <span className={styles.featuredDate}>{formatDate(article.created_at)}</span>
            </div>

            <h1 className={styles.articleMainTitle} id="article-title">{article.title}</h1>
            <p className={styles.articleLead}>
              Um artigo publicado no estudantedeti para transformar temas tecnicos em leitura clara,
              organizada e facil de revisitar.
            </p>

            <div className={styles.articleMetaBar}>
              <span>Por {article.author?.name ?? "Equipe editorial"}</span>
              <span>Atualizado em {formatDate(article.updated_at)}</span>
            </div>
          </div>

          <aside className={styles.articleHeroSide} aria-label="Compartilhamento e atalhos">
            <span className={styles.panelLabel}>Compartilhar</span>
            <div className={styles.shareStack}>
              <a className={styles.shareLink} href={`https://www.linkedin.com/sharing/share-offsite/?url=${shareUrlEncoded}`} rel="noreferrer" target="_blank">LinkedIn</a>
              <a className={styles.shareLink} href={`https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrlEncoded}`} rel="noreferrer" target="_blank">X</a>
              <a className={styles.shareLink} href={`https://wa.me/?text=${shareText}%20${shareUrlEncoded}`} rel="noreferrer" target="_blank">WhatsApp</a>
            </div>
            <Link className={styles.secondaryAction} to={hasDashboardSession ? "/app/dashboard" : "/app/login"}>
              {hasDashboardSession ? "Abrir dashboard" : "Entrar no painel"}
            </Link>
          </aside>
        </section>

        <section className={styles.articleLayout} id="conteudo-principal" tabIndex={-1}>
          <article className={styles.articleBodyCard} aria-labelledby="article-title">
            <p className={styles.articleBody}>{article.content}</p>
          </article>

          <aside className={styles.sideColumn}>
            <section className={styles.sideCard} aria-labelledby="article-nav-title">
              <span className={styles.eyebrow}>Navegacao</span>
              <h2 className={styles.sideTitle} id="article-nav-title">Volte para a capa ou siga lendo.</h2>
              <div className={styles.sideList}>
                <Link className={styles.sideLink} to="/">
                  <strong>Home editorial</strong>
                  <span>Ver a selecao completa</span>
                </Link>
                <Link className={styles.sideLink} to={hasDashboardSession ? "/app/dashboard" : "/app/login"}>
                  <strong>{hasDashboardSession ? "Painel" : "Login"}</strong>
                  <span>{hasDashboardSession ? "Abrir a area administrativa" : "Acessar a area administrativa"}</span>
                </Link>
                <Link className={styles.sideLink} to="/contato">
                  <strong>Contato</strong>
                  <span>Entre em contato com o estudantedeti</span>
                </Link>
              </div>
            </section>
          </aside>
        </section>

        <section className={styles.commentsSection} id="comentarios" aria-labelledby="comments-title">
          <div className={styles.sectionHeader}>
            <div>
              <span className={styles.eyebrow}>Comentarios</span>
              <h2 className={styles.sectionTitle} id="comments-title">Converse sobre este artigo</h2>
              <p className={styles.sectionText}>
                Para comentar, o leitor precisa entrar com uma conta Google. Isso mantem a conversa identificada e reduz spam.
              </p>
            </div>
            <span className={styles.pageBadge} aria-live="polite">{isCommentsLoading ? "Carregando..." : `${comments.length} comentario(s)`}</span>
          </div>

          <div className={styles.commentsLayout}>
            <div className={styles.commentsColumn}>
              {siteUser ? (
                <section className={styles.commentAuthCard} aria-labelledby="comment-form-title">
                  <div className={styles.commentTopBar}>
                    <div className={styles.commentAuthor}>
                      {siteUser.avatar_url ? (
                        <img alt={siteUser.name} className={styles.commentAvatarImage} src={siteUser.avatar_url} />
                      ) : (
                        <span className={styles.commentAvatarFallback}>{getInitials(siteUser.name)}</span>
                      )}
                      <div>
                        <strong>{siteUser.name}</strong>
                        <span>{siteUser.email}</span>
                      </div>
                    </div>
                    <button className={styles.secondaryAction} onClick={() => void handleCommentLogout()} type="button">
                      Sair do Google
                    </button>
                  </div>

                  <form className={styles.commentComposer} onSubmit={handleCommentSubmit}>
                    <h3 className="sr-only" id="comment-form-title">Formulario de comentario</h3>
                    <label className={styles.commentLabel} htmlFor="commentBody">Seu comentario</label>
                    <textarea
                      className={styles.commentTextarea}
                      id="commentBody"
                      maxLength={1500}
                      onChange={(event) => setCommentBody(event.target.value)}
                      placeholder="Escreva uma contribuicao util para este artigo."
                      value={commentBody}
                    />
                    <div className={styles.botTrapField} aria-hidden="true">
                      <label htmlFor="commentWebsite">Deixe este campo em branco</label>
                      <input
                        id="commentWebsite"
                        tabIndex={-1}
                        autoComplete="off"
                        value={commentWebsite}
                        onChange={(event) => setCommentWebsite(event.target.value)}
                      />
                    </div>
                    <div className={styles.commentCaptchaRow}>
                      <label className={styles.commentLabel} htmlFor="commentCaptcha">Quanto e {commentCaptcha.left} + {commentCaptcha.right}?</label>
                      <input
                        className={styles.commentCaptchaInput}
                        id="commentCaptcha"
                        inputMode="numeric"
                        value={commentCaptchaAnswer}
                        onChange={(event) => setCommentCaptchaAnswer(event.target.value.replace(/\D/g, "").slice(0, 2))}
                      />
                    </div>
                    <div className={styles.commentActionRow}>
                      <span className={styles.commentHint}>Comentarios com identificacao Google ficam mais confiaveis para a comunidade.</span>
                      <button className={styles.primaryAction} disabled={isCommentSubmitting || commentBody.trim().length < 2} type="submit">
                        {isCommentSubmitting ? "Publicando..." : "Publicar comentario"}
                      </button>
                    </div>
                  </form>
                </section>
              ) : (
                <section className={styles.commentAuthCard} aria-labelledby="google-comment-title">
                  <span className={styles.panelLabel}>Entre para comentar</span>
                  <h3 className={styles.sideTitle} id="google-comment-title">Use sua conta Google para participar da conversa.</h3>
                  <p className={styles.sectionText}>
                    O site aceita comentarios somente de leitores autenticados com Google.
                  </p>
                  {googleClientId ? (
                    <>
                      <p className={styles.commentNotice}>
                        Clique no botao oficial do Google abaixo para entrar e comentar.
                      </p>
                      <div className={styles.googleButtonSlot} ref={googleButtonRef} aria-label="Entrar com Google" />
                    </>
                  ) : (
                    <div className={styles.commentNotice}>
                      O login Google ainda nao foi configurado no frontend. Defina <code>VITE_GOOGLE_CLIENT_ID</code>.
                    </div>
                  )}
                </section>
              )}

              {commentMessage ? <div className={styles.commentSuccess} role="status" aria-live="polite">{commentMessage}</div> : null}
              {commentError ? <div className={styles.commentError} role="alert">{commentError}</div> : null}

              <div className={styles.commentList}>
                {!isCommentsLoading && comments.length === 0 ? (
                  <div className={styles.infoCard} role="status" aria-live="polite">
                    <span className={styles.eyebrow}>Seja o primeiro</span>
                    <p className={styles.sectionText}>Ainda nao ha comentarios publicados neste artigo.</p>
                  </div>
                ) : null}

                {comments.map((comment) => (
                  <article className={styles.commentCard} key={comment.id}>
                    <div className={styles.commentTopBar}>
                      <div className={styles.commentAuthor}>
                        {comment.author?.avatar_url ? (
                          <img alt={comment.author.name} className={styles.commentAvatarImage} src={comment.author.avatar_url} />
                        ) : (
                          <span className={styles.commentAvatarFallback}>{getInitials(comment.author?.name)}</span>
                        )}
                        <div>
                          <strong>{comment.author?.name ?? "Leitor do site"}</strong>
                          <span>{formatDate(comment.created_at)}</span>
                        </div>
                      </div>
                      <span className={styles.commentProvider}>Google</span>
                    </div>
                    <p className={styles.commentBodyText}>{comment.body}</p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        {relatedArticles.length > 0 ? (
          <section className={styles.relatedSection} id="relacionados" aria-labelledby="related-title">
            <div className={styles.sectionHeader}>
              <div>
                <span className={styles.eyebrow}>Continue lendo</span>
                <h2 className={styles.sectionTitle} id="related-title">Outros artigos publicados</h2>
              </div>
            </div>

            <div className={styles.articleGrid}>
              {relatedArticles.map((relatedArticle) => {
                const relatedTag = getArticleTag(relatedArticle);

                return (
                  <Link className={styles.articleCard} key={relatedArticle.id} to={`/artigos/${relatedArticle.id}/${slugify(relatedArticle.title)}`}>
                    {relatedArticle.image_url ? <img alt={relatedArticle.title} className={styles.cardImage} src={relatedArticle.image_url} /> : null}
                    <div className={styles.cardTopline}>
                      <span className={`${styles.tag} ${styles[`tag${relatedTag.tone}`]}`}>{relatedTag.label}</span>
                      <span className={styles.cardDate}>{formatDate(relatedArticle.created_at)}</span>
                    </div>
                    <h3 className={styles.cardTitle}>{relatedArticle.title}</h3>
                    <p className={styles.cardText}>
                      {relatedArticle.content.slice(0, 170)}
                      {relatedArticle.content.length > 170 ? "..." : ""}
                    </p>
                    <div className={styles.cardBottom}>
                      <span className={styles.authorLine}>{relatedArticle.author?.name ?? "Equipe editorial"}</span>
                      <span className={styles.cardCta}>Ler artigo</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        ) : null}
      </div>
    </main>
  );
}
