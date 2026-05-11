import { useEffect, useRef, useState, useTransition } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import styles from "./DashboardPage.module.css";
import {
  type AnalyticsSummary,
  type ContactMessage,
  type SiteAsset,
  apiRequest,
  buildSitePagePath,
  defaultArticleForm,
  defaultSitePageForm,
  formatDate,
  getErrorMessage,
  slugify,
} from "../lib/api";
import type { Article, Comment, SitePage, User } from "../lib/api";
import { clearSession, getStoredToken, getStoredUser, persistSession } from "../lib/session";

type AdminSection = "analytics" | "pages" | "files" | "articles" | "users" | "comments" | "contacts" | "security";

type TwoFactorState = {
  enabled: boolean;
  has_secret: boolean;
  secret?: string;
  otpauth_url?: string;
};

const defaultUserForm = {
  name: "",
  email: "",
  password: "",
  passwordConfirmation: "",
};

const defaultTwoFactorForm = {
  code: "",
};

const defaultAssetForm = {
  title: "",
};

export function DashboardPage() {
  const navigate = useNavigate();
  const token = getStoredToken();
  const storedUser = getStoredUser();
  const [activeSection, setActiveSection] = useState<AdminSection>("pages");
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  const [articles, setArticles] = useState<Article[]>([]);
  const [sitePages, setSitePages] = useState<SitePage[]>([]);
  const [siteAssets, setSiteAssets] = useState<SiteAsset[]>([]);
  const [adminUsers, setAdminUsers] = useState<User[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [contactMessages, setContactMessages] = useState<ContactMessage[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [twoFactorState, setTwoFactorState] = useState<TwoFactorState | null>(null);

  const [articleForm, setArticleForm] = useState(defaultArticleForm);
  const [editingArticleId, setEditingArticleId] = useState<number | null>(null);
  const [articleImage, setArticleImage] = useState<File | null>(null);
  const [removeArticleImage, setRemoveArticleImage] = useState(false);

  const [sitePageForm, setSitePageForm] = useState(defaultSitePageForm);
  const [editingSitePageId, setEditingSitePageId] = useState<number | null>(null);
  const [isVisualEditorOpen, setIsVisualEditorOpen] = useState(false);
  const visualEditorRef = useRef<HTMLDivElement | null>(null);

  const [userForm, setUserForm] = useState(defaultUserForm);
  const [editingUserId, setEditingUserId] = useState<number | null>(null);

  const [twoFactorForm, setTwoFactorForm] = useState(defaultTwoFactorForm);
  const [assetForm, setAssetForm] = useState(defaultAssetForm);
  const [assetFile, setAssetFile] = useState<File | null>(null);

  useEffect(() => {
    if (!token) {
      navigate("/app/login", { replace: true });
      return;
    }

    void loadDashboardData();
  }, [navigate, token]);

  useEffect(() => {
    const editor = visualEditorRef.current;

    if (!editor || document.activeElement === editor) {
      return;
    }

    if (editor.innerHTML !== sitePageForm.content_html) {
      editor.innerHTML = sitePageForm.content_html;
    }
  }, [isVisualEditorOpen, sitePageForm.content_html]);

  async function loadDashboardData() {
    if (!token) return;

    try {
      const [articlesResponse, pagesResponse, assetsResponse, usersResponse, commentsResponse, contactMessagesResponse, analyticsResponse, twoFactorResponse] = await Promise.all([
        apiRequest<Article[]>("/articles", {}, token),
        apiRequest<SitePage[]>("/admin/site-pages", {}, token),
        apiRequest<SiteAsset[]>("/admin/site-assets", {}, token),
        apiRequest<User[]>("/users", {}, token),
        apiRequest<Comment[]>("/comments", {}, token),
        apiRequest<ContactMessage[]>("/contact-messages", {}, token),
        apiRequest<AnalyticsSummary>("/admin/analytics", {}, token),
        apiRequest<TwoFactorState>("/admin/two-factor", {}, token),
      ]);

      setArticles(articlesResponse);
      setSitePages(pagesResponse);
      setSiteAssets(assetsResponse);
      setAdminUsers(usersResponse);
      setComments(commentsResponse);
      setContactMessages(contactMessagesResponse);
      setAnalytics(analyticsResponse);
      setTwoFactorState(twoFactorResponse);
    } catch (error) {
      const nextMessage = getErrorMessage(error);
      setErrorMessage(nextMessage);

      if (nextMessage.toLowerCase().includes("401") || nextMessage.toLowerCase().includes("unauth")) {
        clearSession();
        navigate("/app/login", { replace: true });
      }
    }
  }

  function resetFeedback() {
    setMessage("");
    setErrorMessage("");
  }

  function resetAssetForm() {
    setAssetForm(defaultAssetForm);
    setAssetFile(null);
  }

  function formatBytes(size: number) {
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
    if (size < 1024 * 1024 * 1024) return `${(size / (1024 * 1024)).toFixed(1)} MB`;
    return `${(size / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  }

  async function copyAssetValue(value: string, successText: string) {
    resetFeedback();

    try {
      await navigator.clipboard.writeText(value);
      setMessage(successText);
    } catch {
      setErrorMessage("Nao foi possivel copiar automaticamente. Tente copiar manualmente.");
    }
  }

  function buildAssetSnippet(asset: SiteAsset) {
    if (asset.asset_type === "images") {
      return `<img src="${asset.public_url}" alt="${asset.title}">`;
    }

    if (asset.asset_type === "videos") {
      return `<video controls src="${asset.public_url}"></video>`;
    }

    return `<a href="${asset.public_url}" target="_blank" rel="noreferrer">${asset.title}</a>`;
  }

  function handleLogout() {
    if (!token) {
      clearSession();
      navigate("/app/login", { replace: true });
      return;
    }

    startTransition(async () => {
      try {
        await apiRequest<{ message: string }>("/logout", { method: "POST" }, token);
      } catch {
      } finally {
        clearSession();
        navigate("/app/login", { replace: true });
      }
    });
  }

  function startEditArticle(article: Article) {
    setActiveSection("articles");
    setEditingArticleId(article.id);
    setArticleForm({
      title: article.title,
      content: article.content,
    });
    setArticleImage(null);
    setRemoveArticleImage(false);
    resetFeedback();
  }

  function resetArticleForm() {
    setEditingArticleId(null);
    setArticleForm(defaultArticleForm);
    setArticleImage(null);
    setRemoveArticleImage(false);
  }

  async function handleArticleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    resetFeedback();

    startTransition(async () => {
      try {
        const body = new FormData();
        body.append("title", articleForm.title);
        body.append("content", articleForm.content);

        if (articleImage) {
          body.append("image", articleImage);
        }

        if (editingArticleId && removeArticleImage) {
          body.append("remove_image", "1");
        }

        const response = await apiRequest<{ message: string; article: Article }>(
          editingArticleId ? `/articles/${editingArticleId}` : "/articles",
          {
            method: "POST",
            body,
            headers: editingArticleId ? { "X-HTTP-Method-Override": "PUT" } : undefined,
          },
          token,
        );

        setMessage(response.message);
        resetArticleForm();
        setArticles(await apiRequest<Article[]>("/articles", {}, token));
      } catch (error) {
        setErrorMessage(getErrorMessage(error));
      }
    });
  }

  async function handleDeleteArticle(articleId: number) {
    if (!token) return;
    resetFeedback();

    startTransition(async () => {
      try {
        const response = await apiRequest<{ message: string }>(`/articles/${articleId}`, { method: "DELETE" }, token);
        setMessage(response.message);
        if (editingArticleId === articleId) {
          resetArticleForm();
        }
        setArticles(await apiRequest<Article[]>("/articles", {}, token));
      } catch (error) {
        setErrorMessage(getErrorMessage(error));
      }
    });
  }

  function startEditSitePage(page: SitePage) {
    setActiveSection("pages");
    setEditingSitePageId(page.id);
    setIsVisualEditorOpen(false);
    setSitePageForm({
      name: page.name,
      slug: page.slug,
      nav_label: page.nav_label,
      title: page.title,
      meta_description: page.meta_description ?? "",
      content_html: page.content_html,
      custom_css: page.custom_css ?? "",
      is_published: page.is_published,
      show_in_header: page.show_in_header,
      show_in_footer: page.show_in_footer,
      sort_order: page.sort_order,
    });
    resetFeedback();
  }

  function resetSitePageForm() {
    setEditingSitePageId(null);
    setSitePageForm(defaultSitePageForm);
    setIsVisualEditorOpen(false);
  }

  function updateSitePageHtml(nextHtml: string) {
    setSitePageForm((current) => ({ ...current, content_html: nextHtml }));
  }

  function syncVisualEditor() {
    const editorHtml = visualEditorRef.current?.innerHTML;

    if (typeof editorHtml === "string") {
      updateSitePageHtml(editorHtml);
    }
  }

  function runEditorCommand(command: string, value?: string) {
    visualEditorRef.current?.focus();
    document.execCommand(command, false, value);
    syncVisualEditor();
  }

  function handleEditorLink() {
    const url = window.prompt("Informe a URL do link");

    if (!url?.trim()) {
      return;
    }

    runEditorCommand("createLink", url.trim());
  }

  function handleHtmlSourceChange(nextHtml: string) {
    updateSitePageHtml(nextHtml);

    if (visualEditorRef.current) {
      visualEditorRef.current.innerHTML = nextHtml;
    }
  }

  function toggleVisualEditor() {
    setIsVisualEditorOpen((current) => {
      if (current) {
        syncVisualEditor();
      }

      return !current;
    });
  }

  async function handleSitePageSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    resetFeedback();

    startTransition(async () => {
      try {
        const payload = {
          ...sitePageForm,
          sort_order: Number(sitePageForm.sort_order) || 0,
        };

        const response = await apiRequest<{ message: string; page: SitePage }>(
          editingSitePageId ? `/admin/site-pages/${editingSitePageId}` : "/admin/site-pages",
          {
            method: editingSitePageId ? "PUT" : "POST",
            body: JSON.stringify(payload),
          },
          token,
        );

        setMessage(response.message);
        setEditingSitePageId(response.page.id);
        setSitePageForm({
          name: response.page.name,
          slug: response.page.slug,
          nav_label: response.page.nav_label,
          title: response.page.title,
          meta_description: response.page.meta_description ?? "",
          content_html: response.page.content_html,
          custom_css: response.page.custom_css ?? "",
          is_published: response.page.is_published,
          show_in_header: response.page.show_in_header,
          show_in_footer: response.page.show_in_footer,
          sort_order: response.page.sort_order,
        });
        setSitePages(await apiRequest<SitePage[]>("/admin/site-pages", {}, token));
      } catch (error) {
        setErrorMessage(getErrorMessage(error));
      }
    });
  }

  async function handleDeleteSitePage(pageId: number) {
    if (!token) return;
    resetFeedback();

    startTransition(async () => {
      try {
        const response = await apiRequest<{ message: string }>(`/admin/site-pages/${pageId}`, { method: "DELETE" }, token);
        setMessage(response.message);
        if (editingSitePageId === pageId) {
          resetSitePageForm();
        }
        setSitePages(await apiRequest<SitePage[]>("/admin/site-pages", {}, token));
      } catch (error) {
        setErrorMessage(getErrorMessage(error));
      }
    });
  }

  async function handleAssetSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !assetFile) {
      setErrorMessage("Selecione um arquivo para enviar.");
      return;
    }

    resetFeedback();

    startTransition(async () => {
      try {
        const body = new FormData();
        body.append("file", assetFile);

        if (assetForm.title.trim()) {
          body.append("title", assetForm.title.trim());
        }

        const response = await apiRequest<{ message: string; asset: SiteAsset }>(
          "/admin/site-assets",
          {
            method: "POST",
            body,
          },
          token,
        );

        setMessage(response.message);
        resetAssetForm();
        setSiteAssets(await apiRequest<SiteAsset[]>("/admin/site-assets", {}, token));
      } catch (error) {
        setErrorMessage(getErrorMessage(error));
      }
    });
  }

  async function handleDeleteAsset(assetId: number) {
    if (!token) return;
    resetFeedback();

    startTransition(async () => {
      try {
        const response = await apiRequest<{ message: string }>(`/admin/site-assets/${assetId}`, { method: "DELETE" }, token);
        setMessage(response.message);
        setSiteAssets(await apiRequest<SiteAsset[]>("/admin/site-assets", {}, token));
      } catch (error) {
        setErrorMessage(getErrorMessage(error));
      }
    });
  }

  function startEditUser(user: User) {
    setActiveSection("users");
    setEditingUserId(user.id);
    setUserForm({
      name: user.name,
      email: user.email,
      password: "",
      passwordConfirmation: "",
    });
    resetFeedback();
  }

  function resetUserForm() {
    setEditingUserId(null);
    setUserForm(defaultUserForm);
  }

  async function handleUserSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    resetFeedback();

    startTransition(async () => {
      try {
        const payload: Record<string, unknown> = {
          name: userForm.name,
          email: userForm.email,
          can_access_dashboard: true,
        };

        if (userForm.password) {
          payload.password = userForm.password;
          payload.password_confirmation = userForm.passwordConfirmation;
        }

        const response = await apiRequest<{ message: string; user?: User }>(
          editingUserId ? `/users/${editingUserId}` : "/register",
          {
            method: editingUserId ? "PUT" : "POST",
            body: JSON.stringify(payload),
          },
          token,
        );

        setMessage(response.message);
        resetUserForm();
        setAdminUsers(await apiRequest<User[]>("/users", {}, token));
      } catch (error) {
        setErrorMessage(getErrorMessage(error));
      }
    });
  }

  async function handleDeleteUser(userId: number) {
    if (!token) return;
    resetFeedback();

    startTransition(async () => {
      try {
        const response = await apiRequest<{ message: string }>(`/users/${userId}`, { method: "DELETE" }, token);
        setMessage(response.message);
        if (editingUserId === userId) {
          resetUserForm();
        }
        setAdminUsers(await apiRequest<User[]>("/users", {}, token));
      } catch (error) {
        setErrorMessage(getErrorMessage(error));
      }
    });
  }

  async function handleDeleteComment(commentId: number) {
    if (!token) return;
    resetFeedback();

    startTransition(async () => {
      try {
        const response = await apiRequest<{ message: string }>(`/comments/${commentId}`, { method: "DELETE" }, token);
        setMessage(response.message);
        setComments(await apiRequest<Comment[]>("/comments", {}, token));
      } catch (error) {
        setErrorMessage(getErrorMessage(error));
      }
    });
  }

  async function handleStartTwoFactor() {
    if (!token) return;
    resetFeedback();

    startTransition(async () => {
      try {
        const response = await apiRequest<{ message: string; secret: string; otpauth_url: string; enabled: boolean }>(
          "/admin/two-factor/setup",
          { method: "POST" },
          token,
        );

        setMessage(response.message);
        setTwoFactorState({
          enabled: response.enabled,
          has_secret: true,
          secret: response.secret,
          otpauth_url: response.otpauth_url,
        });
      } catch (error) {
        setErrorMessage(getErrorMessage(error));
      }
    });
  }

  async function handleConfirmTwoFactor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    resetFeedback();

    startTransition(async () => {
      try {
        const response = await apiRequest<{ message: string; enabled: boolean }>(
          "/admin/two-factor/confirm",
          {
            method: "POST",
            body: JSON.stringify({ code: twoFactorForm.code }),
          },
          token,
        );

        setMessage(response.message);
        setTwoFactorForm(defaultTwoFactorForm);
        setTwoFactorState(await apiRequest<TwoFactorState>("/admin/two-factor", {}, token));

        if (response.enabled && storedUser) {
          persistSession({ ...storedUser, two_factor_enabled: true }, token);
        }
      } catch (error) {
        setErrorMessage(getErrorMessage(error));
      }
    });
  }

  async function handleDisableTwoFactor() {
    if (!token) return;
    resetFeedback();

    startTransition(async () => {
      try {
        const response = await apiRequest<{ message: string; enabled: boolean }>("/admin/two-factor", { method: "DELETE" }, token);
        setMessage(response.message);
        setTwoFactorForm(defaultTwoFactorForm);
        setTwoFactorState({
          enabled: response.enabled,
          has_secret: false,
        });

        if (storedUser) {
          persistSession({ ...storedUser, two_factor_enabled: false }, token);
        }
      } catch (error) {
        setErrorMessage(getErrorMessage(error));
      }
    });
  }

  function handleSitePageNameChange(event: ChangeEvent<HTMLInputElement>) {
    const nextName = event.target.value;
    setSitePageForm((current) => ({
      ...current,
      name: nextName,
      slug: editingSitePageId ? current.slug : slugify(nextName),
      nav_label: editingSitePageId || current.nav_label ? current.nav_label : nextName,
    }));
  }

  function renderSidebarButton(section: AdminSection, label: string, description: string, count?: number) {
    const isActive = activeSection === section;

    return (
      <button
        type="button"
        className={isActive ? styles.sidebarButtonActive : styles.sidebarButton}
        onClick={() => {
          resetFeedback();
          setActiveSection(section);
        }}
      >
        <span className={styles.sidebarButtonLabel}>{label}</span>
        <span className={styles.sidebarButtonDescription}>{description}</span>
        {typeof count === "number" ? <strong className={styles.sidebarCount}>{count}</strong> : null}
      </button>
    );
  }

  function renderAnalyticsWorkspace() {
    const topLocations = analytics?.top_locations ?? [];
    const deviceBreakdown = analytics?.device_breakdown ?? [];
    const googleAnalytics = analytics?.google_analytics;
    const googleTopLocations = googleAnalytics?.top_locations ?? [];

    return (
      <section className={styles.workspaceSection}>
        <div className={styles.sectionHead}>
          <div>
            <span className={styles.eyebrow}>Metricas</span>
            <h2>Visao geral de acessos do site</h2>
            <p>Acompanhe visitantes, paginas mais acessadas e os movimentos mais recentes do portal sem depender de ferramenta externa.</p>
          </div>
        </div>

        <div className={styles.analyticsHero}>
          <div className={styles.stat}>
            <span className={styles.statLabel}>Visualizacoes totais</span>
            <strong className={styles.statValue}>{analytics?.overview.total_views ?? 0}</strong>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>Visitantes unicos</span>
            <strong className={styles.statValue}>{analytics?.overview.unique_visitors ?? 0}</strong>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>Ultimos 7 dias</span>
            <strong className={styles.statValue}>{analytics?.overview.views_last_7_days ?? 0}</strong>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>Visitantes 7 dias</span>
            <strong className={styles.statValue}>{analytics?.overview.unique_visitors_last_7_days ?? 0}</strong>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>Ultimos 30 dias</span>
            <strong className={styles.statValue}>{analytics?.overview.views_last_30_days ?? 0}</strong>
          </div>
        </div>

        <div className={styles.workspaceSplitWide}>
          <div className={styles.editorColumn}>
            <div className={styles.subsectionCard}>
              <div className={styles.subsectionHead}>
                <div>
                  <h3>Paginas mais acessadas</h3>
                  <p>As dez rotas com mais visualizacoes e visitantes unicos.</p>
                </div>
              </div>

              <div className={styles.stackList}>
                {analytics?.top_pages.map((page) => (
                  <article key={`${page.page_type}-${page.page_key}`} className={styles.rowCard}>
                    <div className={styles.rowCardBody}>
                      <strong>{page.page_title || page.path}</strong>
                      <span>{page.path}</span>
                      <small>
                        {page.views} visualizacoes / {page.unique_visitors} visitantes unicos
                      </small>
                    </div>
                    <div className={styles.analyticsBadge}>{page.page_type}</div>
                  </article>
                )) ?? null}
              </div>
            </div>

            <div className={styles.subsectionCard}>
              <div className={styles.subsectionHead}>
                <div>
                  <h3>Evolucao diaria</h3>
                  <p>Recorte dos ultimos 7 dias para entender tendencia de leitura.</p>
                </div>
              </div>

              <div className={styles.stackList}>
                {analytics?.daily_views.map((day) => (
                  <article key={day.day} className={styles.rowCard}>
                    <div className={styles.rowCardBody}>
                      <strong>{day.day}</strong>
                      <span>{day.views} visualizacoes no dia</span>
                    </div>
                    <div className={styles.analyticsMiniStat}>{day.unique_visitors} unicos</div>
                  </article>
                )) ?? null}
              </div>
            </div>

            <div className={styles.subsectionCard}>
              <div className={styles.subsectionHead}>
                <div>
                  <h3>Google Analytics 4</h3>
                  <p>Resumo complementar puxado diretamente da propriedade GA4 configurada.</p>
                </div>
              </div>

              {googleAnalytics ? (
                <>
                  <div className={styles.analyticsHero}>
                    <div className={styles.stat}>
                      <span className={styles.statLabel}>Views 30 dias</span>
                      <strong className={styles.statValue}>{googleAnalytics.overview.views_last_30_days}</strong>
                    </div>
                    <div className={styles.stat}>
                      <span className={styles.statLabel}>Sessoes 30 dias</span>
                      <strong className={styles.statValue}>{googleAnalytics.overview.sessions_last_30_days}</strong>
                    </div>
                    <div className={styles.stat}>
                      <span className={styles.statLabel}>Usuarios 30 dias</span>
                      <strong className={styles.statValue}>{googleAnalytics.overview.users_last_30_days}</strong>
                    </div>
                    <div className={styles.stat}>
                      <span className={styles.statLabel}>Novos usuarios</span>
                      <strong className={styles.statValue}>{googleAnalytics.overview.new_users_last_30_days}</strong>
                    </div>
                  </div>

                  <div className={styles.stackList}>
                    {googleAnalytics.top_pages.map((page) => (
                      <article key={`ga-${page.path}-${page.page_title}`} className={styles.rowCard}>
                        <div className={styles.rowCardBody}>
                          <strong>{page.page_title || page.path}</strong>
                          <span>{page.path}</span>
                          <small>
                            {page.views} views / {page.unique_visitors} usuarios
                          </small>
                        </div>
                        <div className={styles.analyticsBadge}>GA4</div>
                      </article>
                    ))}
                  </div>
                </>
              ) : (
                <div className={styles.tip}>Configure as credenciais da Google Analytics Data API no backend para exibir esse painel.</div>
              )}
            </div>

          </div>

          <aside className={styles.previewColumn}>
            <div className={styles.subsectionCard}>
              <div className={styles.subsectionHead}>
                <div>
                  <h3>Principais origens</h3>
                  <p>Referenciadores mais frequentes para o conteudo do site.</p>
                </div>
              </div>

              <div className={styles.stackList}>
                {analytics?.top_referrers.length ? (
                  analytics.top_referrers.map((referrer) => (
                    <article key={referrer.referrer} className={styles.articleCard}>
                      <strong>{referrer.referrer}</strong>
                      <span className={styles.articleMeta}>{referrer.views} acessos encaminhados</span>
                    </article>
                  ))
                ) : (
                  <div className={styles.tip}>As origens aparecem aqui assim que o site receber visitas com referenciador.</div>
                )}
              </div>
            </div>

            <div className={styles.subsectionCard}>
              <div className={styles.subsectionHead}>
                <div>
                  <h3>Visualizacoes por dispositivo</h3>
                  <p>Distribuicao das visitas entre desktop, tablet e mobile.</p>
                </div>
              </div>

              <div className={styles.stackList}>
                {deviceBreakdown.length ? (
                  deviceBreakdown.map((device) => {
                    const label =
                      device.device_type === "desktop"
                        ? "Desktop"
                        : device.device_type === "tablet"
                          ? "Tablet"
                          : device.device_type === "mobile"
                            ? "Mobile"
                            : "Nao identificado";

                    return (
                      <article key={label} className={styles.articleCard}>
                        <strong>{label}</strong>
                        <span className={styles.articleMeta}>
                          {device.views} visualizacoes / {device.unique_visitors} visitantes unicos
                        </span>
                      </article>
                    );
                  })
                ) : (
                  <div className={styles.tip}>As metricas por dispositivo aparecem aqui assim que novas visitas forem registradas com a classificacao habilitada.</div>
                )}
              </div>
            </div>

            <div className={styles.subsectionCard}>
              <div className={styles.subsectionHead}>
                <div>
                  <h3>Localizacao dos visitantes</h3>
                  <p>Cidades, estados e paises mais frequentes a partir da localizacao aproximada do IP.</p>
                </div>
              </div>

              <div className={styles.stackList}>
                {topLocations.length ? (
                  topLocations.map((location, index) => {
                    const parts = [location.city, location.state, location.country].filter(Boolean);
                    const label = parts.length ? parts.join(" / ") : "Localizacao nao identificada";

                    return (
                      <article key={`${label}-${index}`} className={styles.articleCard}>
                        <strong>{label}</strong>
                        <span className={styles.articleMeta}>
                          {location.views} visualizacoes / {location.unique_visitors} visitantes unicos
                        </span>
                      </article>
                    );
                  })
                ) : (
                  <div className={styles.tip}>As localizacoes aparecem aqui assim que novas visitas forem registradas com a resolucao geografica habilitada.</div>
                )}
              </div>
            </div>

            <div className={styles.subsectionCard}>
              <div className={styles.subsectionHead}>
                <div>
                  <h3>Localizacao no GA4</h3>
                  <p>Top cidades e estados reportados pelo Google Analytics 4.</p>
                </div>
              </div>

              <div className={styles.stackList}>
                {googleTopLocations.length ? (
                  googleTopLocations.map((location, index) => {
                    const parts = [location.city, location.state, location.country].filter(Boolean);
                    const label = parts.length ? parts.join(" / ") : "Localizacao nao identificada";

                    return (
                      <article key={`ga-location-${label}-${index}`} className={styles.articleCard}>
                        <strong>{label}</strong>
                        <span className={styles.articleMeta}>
                          {location.views} views / {location.unique_visitors} usuarios
                        </span>
                      </article>
                    );
                  })
                ) : (
                  <div className={styles.tip}>As localizacoes do Google Analytics aparecem aqui assim que a API estiver configurada e houver dados disponiveis.</div>
                )}
              </div>
            </div>

          </aside>
        </div>
      </section>
    );
  }

  function renderPagesWorkspace() {
    return (
      <section className={styles.workspaceSection}>
        <div className={styles.sectionHead}>
          <div>
            <span className={styles.eyebrow}>Paginas</span>
            <h2>Editor amplo para paginas do portal</h2>
            <p>Escolha uma pagina no painel lateral, edite o conteudo com mais espaco e salve as alteracoes sem preview ocupando a tela.</p>
          </div>
          <div className={styles.navActions}>
            <button className={styles.ghostButton} type="button" onClick={resetSitePageForm}>
              Nova pagina
            </button>
          </div>
        </div>

        <div className={styles.pagesWorkspaceSplit}>
          <div className={styles.editorColumn}>
            <div className={`${styles.subsectionCard} ${styles.pageEditorCard}`}>
              <div className={styles.subsectionHead}>
                <div>
                  <h3>Detalhes</h3>
                  <p>{editingSitePageId ? "Edite os dados da pagina e publique as alteracoes." : "Cadastre uma nova pagina para o portal."}</p>
                </div>
                {editingSitePageId ? (
                  <Link className={styles.linkButton} to={buildSitePagePath(sitePageForm.slug)} target="_blank" rel="noreferrer">
                    Abrir pagina
                  </Link>
                ) : null}
              </div>

              <form className={`${styles.form} ${styles.pageEditorForm}`} onSubmit={handleSitePageSubmit}>
                <div className={styles.formGrid}>
                  <div className={styles.field}>
                    <label htmlFor="pageName">Nome interno</label>
                    <input id="pageName" value={sitePageForm.name} onChange={handleSitePageNameChange} />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="pageSlug">Slug</label>
                    <input id="pageSlug" value={sitePageForm.slug} onChange={(event) => setSitePageForm((current) => ({ ...current, slug: slugify(event.target.value) }))} />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="pageNavLabel">Rotulo no menu</label>
                    <input id="pageNavLabel" value={sitePageForm.nav_label} onChange={(event) => setSitePageForm((current) => ({ ...current, nav_label: event.target.value }))} />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="pageSortOrder">Ordem</label>
                    <input
                      id="pageSortOrder"
                      type="number"
                      min={0}
                      value={sitePageForm.sort_order}
                      onChange={(event) => setSitePageForm((current) => ({ ...current, sort_order: Number(event.target.value) }))}
                    />
                  </div>
                </div>

                <div className={styles.field}>
                  <label htmlFor="pageTitle">Titulo da pagina</label>
                  <input id="pageTitle" value={sitePageForm.title} onChange={(event) => setSitePageForm((current) => ({ ...current, title: event.target.value }))} />
                </div>

                <div className={styles.field}>
                  <label htmlFor="pageMetaDescription">Meta description</label>
                  <textarea id="pageMetaDescription" value={sitePageForm.meta_description} onChange={(event) => setSitePageForm((current) => ({ ...current, meta_description: event.target.value }))} />
                </div>

                <div className={`${styles.field} ${styles.markupField}`}>
                  <div className={styles.editorHeader}>
                    <div>
                      <span className={styles.fieldLabel} id="pageVisualEditorLabel">Markup</span>
                      <p className={styles.fieldHint}>Edite o HTML diretamente com seguranca. Use o modo visual apenas para ajustes simples de texto.</p>
                    </div>
                  </div>

                  <div className={styles.editorToolbar} aria-label="Ferramentas de formatacao" role="toolbar">
                    <button className={!isVisualEditorOpen ? styles.editorToolbarButtonActive : undefined} type="button" onClick={() => setIsVisualEditorOpen(false)} aria-pressed={!isVisualEditorOpen} aria-controls="pageHtmlSourcePanel" aria-label="Editar HTML" title="Editar HTML">&lt;&gt; HTML</button>
                    <button className={isVisualEditorOpen ? styles.editorToolbarButtonActive : undefined} type="button" onClick={toggleVisualEditor} aria-pressed={isVisualEditorOpen} aria-controls="pageVisualEditor" aria-label="Editar visualmente" title="Editar visualmente">Visual</button>
                    {isVisualEditorOpen ? (
                      <>
                        <button type="button" onClick={() => runEditorCommand("formatBlock", "p")} aria-label="Paragrafo" title="Paragrafo">P</button>
                        <button type="button" onClick={() => runEditorCommand("bold")} aria-label="Negrito" title="Negrito"><strong>B</strong></button>
                        <button type="button" onClick={() => runEditorCommand("italic")} aria-label="Italico" title="Italico"><em>I</em></button>
                        <button type="button" onClick={() => runEditorCommand("underline")} aria-label="Sublinhado" title="Sublinhado"><span className={styles.underlinedIcon}>S</span></button>
                        <button type="button" onClick={() => runEditorCommand("formatBlock", "h2")} aria-label="Titulo" title="Titulo">H2</button>
                        <button type="button" onClick={() => runEditorCommand("insertUnorderedList")} aria-label="Lista" title="Lista">UL</button>
                        <button type="button" onClick={() => runEditorCommand("insertOrderedList")} aria-label="Lista numerada" title="Lista numerada">OL</button>
                        <button type="button" onClick={() => runEditorCommand("justifyLeft")} aria-label="Alinhar a esquerda" title="Alinhar a esquerda">L</button>
                        <button type="button" onClick={() => runEditorCommand("justifyCenter")} aria-label="Centralizar" title="Centralizar">C</button>
                        <button type="button" onClick={() => runEditorCommand("justifyRight")} aria-label="Alinhar a direita" title="Alinhar a direita">R</button>
                        <button type="button" onClick={handleEditorLink} aria-label="Inserir link" title="Inserir link">Link</button>
                        <button type="button" onClick={() => runEditorCommand("unlink")} aria-label="Remover link" title="Remover link">-</button>
                      </>
                    ) : null}
                  </div>

                  {!isVisualEditorOpen ? (
                    <div className={styles.sourcePanel} id="pageHtmlSourcePanel">
                      <label htmlFor="pageHtml">HTML da pagina</label>
                      <textarea
                        id="pageHtml"
                        className={styles.codeArea}
                        value={sitePageForm.content_html}
                        onChange={(event) => handleHtmlSourceChange(event.target.value)}
                      />
                    </div>
                  ) : (
                    <div
                      aria-labelledby="pageVisualEditorLabel"
                      id="pageVisualEditor"
                      className={styles.richTextArea}
                      contentEditable
                      onInput={syncVisualEditor}
                      ref={visualEditorRef}
                      role="textbox"
                      suppressContentEditableWarning
                      tabIndex={0}
                    />
                  )}
                </div>

                <div className={styles.field}>
                  <label htmlFor="pageCss">CSS customizado</label>
                  <textarea
                    id="pageCss"
                    className={styles.codeArea}
                    value={sitePageForm.custom_css}
                    onChange={(event) => setSitePageForm((current) => ({ ...current, custom_css: event.target.value }))}
                  />
                </div>

                <div className={styles.toggleGrid}>
                  <label className={styles.checkboxRow}>
                    <input
                      type="checkbox"
                      checked={sitePageForm.is_published}
                      onChange={(event) => setSitePageForm((current) => ({ ...current, is_published: event.target.checked }))}
                    />
                    Publicada
                  </label>
                  <label className={styles.checkboxRow}>
                    <input
                      type="checkbox"
                      checked={sitePageForm.show_in_header}
                      onChange={(event) => setSitePageForm((current) => ({ ...current, show_in_header: event.target.checked }))}
                    />
                    Mostrar no cabecalho
                  </label>
                  <label className={styles.checkboxRow}>
                    <input
                      type="checkbox"
                      checked={sitePageForm.show_in_footer}
                      onChange={(event) => setSitePageForm((current) => ({ ...current, show_in_footer: event.target.checked }))}
                    />
                    Mostrar no rodape
                  </label>
                </div>

                <div className={styles.actions}>
                  <button className={styles.primaryButton} disabled={isPending} type="submit">
                    {isPending ? "Salvando..." : editingSitePageId ? "Atualizar pagina" : "Criar pagina"}
                  </button>
                  <button className={styles.ghostButton} type="button" onClick={resetSitePageForm}>
                    Limpar formulario
                  </button>
                </div>
              </form>
            </div>

            <div className={styles.subsectionCard}>
              <div className={styles.subsectionHead}>
                <div>
                  <h3>Paginas cadastradas</h3>
                  <p>Escolha uma pagina para carregar no editor ou exclua as paginas livres do portal.</p>
                </div>
              </div>

              <div className={styles.stackList}>
                {sitePages.map((page) => (
                  <article key={page.id} className={styles.rowCard}>
                    <div className={styles.rowCardBody}>
                      <strong>{page.title}</strong>
                      <span>{page.slug}</span>
                      <small>
                        Menu: {page.show_in_header ? "cabecalho" : "fora"} / {page.show_in_footer ? "rodape" : "fora"}
                      </small>
                    </div>
                    <div className={styles.rowActions}>
                      <button className={styles.linkButton} type="button" onClick={() => startEditSitePage(page)}>
                        Editar
                      </button>
                      <button className={styles.dangerButton} type="button" onClick={() => void handleDeleteSitePage(page.id)}>
                        Excluir
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>

          </div>
        </div>
      </section>
    );
  }

  function renderFilesWorkspace() {
    return (
      <section className={styles.workspaceSection}>
        <div className={styles.sectionHead}>
          <div>
            <span className={styles.eyebrow}>Arquivos</span>
            <h2>Biblioteca central para imagens, documentos e videos</h2>
            <p>Envie arquivos uma vez e depois reutilize a URL ou o snippet pronto em paginas, blocos HTML e outros pontos editaveis do portal.</p>
          </div>
          <div className={styles.navActions}>
            <button className={styles.ghostButton} type="button" onClick={resetAssetForm}>
              Novo upload
            </button>
          </div>
        </div>

        <div className={styles.workspaceSplit}>
          <div className={styles.editorColumn}>
            <div className={styles.subsectionCard}>
              <div className={styles.subsectionHead}>
                <div>
                  <h3>Enviar arquivo</h3>
                  <p>A biblioteca aceita imagens, documentos e videos. Depois do envio, copie a URL publica ou o codigo HTML sugerido.</p>
                </div>
              </div>

              <form className={styles.form} onSubmit={handleAssetSubmit}>
                <div className={styles.field}>
                  <label htmlFor="assetTitle">Titulo de referencia</label>
                  <input
                    id="assetTitle"
                    placeholder="Ex.: Banner da home, Ebook Docker, Aula 01"
                    value={assetForm.title}
                    onChange={(event) => setAssetForm({ title: event.target.value })}
                  />
                </div>

                <div className={styles.field}>
                  <label htmlFor="assetFile">Arquivo</label>
                  <input
                    id="assetFile"
                    type="file"
                    accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip,.rar"
                    onChange={(event) => setAssetFile(event.target.files?.[0] ?? null)}
                  />
                  <small className={styles.fieldHint}>
                    Limite configurado no backend: 50 MB por arquivo. Videos maiores podem depender do limite do servidor.
                  </small>
                </div>

                {assetFile ? (
                  <div className={styles.tip}>
                    <strong>Selecionado:</strong> {assetFile.name} ({formatBytes(assetFile.size)})
                  </div>
                ) : null}

                <div className={styles.actions}>
                  <button className={styles.primaryButton} disabled={isPending} type="submit">
                    {isPending ? "Enviando..." : "Enviar arquivo"}
                  </button>
                  <button className={styles.ghostButton} type="button" onClick={resetAssetForm}>
                    Limpar formulario
                  </button>
                </div>
              </form>
            </div>
          </div>

          <aside className={styles.previewColumn}>
            <div className={styles.subsectionCard}>
              <div className={styles.subsectionHead}>
                <div>
                  <h3>Arquivos publicados</h3>
                  <p>Copie a URL publica ou o snippet sugerido para reaproveitar em paginas e blocos HTML.</p>
                </div>
              </div>

              <div className={styles.stackList}>
                {siteAssets.length === 0 ? (
                  <div className={styles.tip}>Nenhum arquivo foi enviado ainda para a biblioteca do site.</div>
                ) : (
                  siteAssets.map((asset) => (
                    <article key={asset.id} className={styles.articleCard}>
                      {asset.asset_type === "images" ? (
                        <img className={styles.assetPreview} src={asset.public_url} alt={asset.title} />
                      ) : asset.asset_type === "videos" ? (
                        <video className={styles.assetPreview} controls preload="metadata" src={asset.public_url} />
                      ) : (
                        <div className={styles.assetPlaceholder}>
                          <strong>{asset.extension.toUpperCase() || "ARQ"}</strong>
                        </div>
                      )}

                      <div className={styles.articleHeader}>
                        <h3>{asset.title}</h3>
                        <span className={styles.status}>{formatDate(asset.created_at)}</span>
                      </div>

                      <p className={styles.articleMeta}>
                        {asset.original_name} · {formatBytes(asset.size_bytes)} · {asset.asset_type}
                      </p>
                      <p className={styles.articleMeta}>{asset.public_url}</p>

                      <div className={styles.rowActions}>
                        <button
                          className={styles.linkButton}
                          type="button"
                          onClick={() => void copyAssetValue(asset.public_url, "URL do arquivo copiada com sucesso.")}
                        >
                          Copiar URL
                        </button>
                        <button
                          className={styles.linkButton}
                          type="button"
                          onClick={() =>
                            void copyAssetValue(
                              buildAssetSnippet(asset),
                              "Snippet HTML copiado com sucesso.",
                            )
                          }
                        >
                          Copiar snippet
                        </button>
                        <a className={styles.linkButton} href={asset.public_url} target="_blank" rel="noreferrer">
                          Abrir
                        </a>
                        <button className={styles.dangerButton} type="button" onClick={() => void handleDeleteAsset(asset.id)}>
                          Excluir
                        </button>
                      </div>
                    </article>
                  ))
                )}
              </div>
            </div>

          </aside>
        </div>
      </section>
    );
  }

  function renderArticlesWorkspace() {
    return (
      <section className={styles.workspaceSection}>
        <div className={styles.sectionHead}>
          <div>
            <span className={styles.eyebrow}>Artigos</span>
            <h2>Publicacao e edicao com mais area horizontal</h2>
            <p>O formulario fica mais largo para facilitar escrita, colagem de texto e revisao antes de salvar.</p>
          </div>
        </div>

        <div className={styles.workspaceSplit}>
          <div className={styles.editorColumn}>
            <div className={styles.subsectionCard}>
              <div className={styles.subsectionHead}>
                <div>
                  <h3>{editingArticleId ? "Editar artigo" : "Novo artigo"}</h3>
                  <p>Use esta area para compor conteudo e preparar a imagem de capa.</p>
                </div>
              </div>

              <form className={styles.form} onSubmit={handleArticleSubmit}>
                <div className={styles.field}>
                  <label htmlFor="articleTitle">Titulo</label>
                  <input id="articleTitle" value={articleForm.title} onChange={(event) => setArticleForm((current) => ({ ...current, title: event.target.value }))} />
                </div>

                <div className={styles.field}>
                  <label htmlFor="articleContent">Conteudo</label>
                  <textarea id="articleContent" className={styles.codeArea} value={articleForm.content} onChange={(event) => setArticleForm((current) => ({ ...current, content: event.target.value }))} />
                </div>

                <div className={styles.field}>
                  <label htmlFor="articleImage">Imagem de capa</label>
                  <input id="articleImage" type="file" accept="image/*" onChange={(event) => setArticleImage(event.target.files?.[0] ?? null)} />
                </div>

                {editingArticleId ? (
                  <label className={styles.checkboxRow}>
                    <input type="checkbox" checked={removeArticleImage} onChange={(event) => setRemoveArticleImage(event.target.checked)} />
                    Remover imagem atual ao salvar
                  </label>
                ) : null}

                <div className={styles.actions}>
                  <button className={styles.primaryButton} disabled={isPending} type="submit">
                    {isPending ? "Salvando..." : editingArticleId ? "Atualizar artigo" : "Publicar artigo"}
                  </button>
                  <button className={styles.ghostButton} type="button" onClick={resetArticleForm}>
                    Limpar formulario
                  </button>
                </div>
              </form>
            </div>
          </div>

          <aside className={styles.previewColumn}>
            <div className={styles.subsectionCard}>
              <div className={styles.subsectionHead}>
                <div>
                  <h3>Artigos publicados</h3>
                  <p>Selecione um artigo para editar ou excluir.</p>
                </div>
              </div>
              <div className={styles.stackList}>
                {articles.map((article) => (
                  <article key={article.id} className={styles.articleCard}>
                    {article.image_url ? <img className={styles.articlePreview} src={article.image_url} alt={article.title} /> : null}
                    <div className={styles.articleHeader}>
                      <h3>{article.title}</h3>
                      <span className={styles.status}>{formatDate(article.created_at)}</span>
                    </div>
                    <p className={styles.articleBody}>
                      {article.content.slice(0, 220)}
                      {article.content.length > 220 ? "..." : ""}
                    </p>
                    <div className={styles.rowActions}>
                      <button className={styles.linkButton} type="button" onClick={() => startEditArticle(article)}>
                        Editar
                      </button>
                      <Link className={styles.linkButton} to={`/artigos/${article.id}/${slugify(article.title)}`} target="_blank" rel="noreferrer">
                        Abrir
                      </Link>
                      <button className={styles.dangerButton} type="button" onClick={() => void handleDeleteArticle(article.id)}>
                        Excluir
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </section>
    );
  }

  function renderUsersWorkspace() {
    return (
      <section className={styles.workspaceSection}>
        <div className={styles.sectionHead}>
          <div>
            <span className={styles.eyebrow}>Usuarios</span>
            <h2>Gestao administrativa centralizada</h2>
            <p>O lado direito fica todo dedicado ao cadastro, edicao e revisao dos administradores do portal.</p>
          </div>
        </div>

        <div className={styles.workspaceSplit}>
          <div className={styles.editorColumn}>
            <div className={styles.subsectionCard}>
              <div className={styles.subsectionHead}>
                <div>
                  <h3>{editingUserId ? "Editar usuario" : "Novo usuario administrativo"}</h3>
                  <p>O cadastro continua restrito ao ambiente administrativo.</p>
                </div>
              </div>

              <form className={styles.form} onSubmit={handleUserSubmit}>
                <div className={styles.field}>
                  <label htmlFor="userName">Nome</label>
                  <input id="userName" value={userForm.name} onChange={(event) => setUserForm((current) => ({ ...current, name: event.target.value }))} />
                </div>

                <div className={styles.field}>
                  <label htmlFor="userEmail">E-mail</label>
                  <input id="userEmail" type="email" value={userForm.email} onChange={(event) => setUserForm((current) => ({ ...current, email: event.target.value }))} />
                </div>

                <div className={styles.formGrid}>
                  <div className={styles.field}>
                    <label htmlFor="userPassword">Senha</label>
                    <input id="userPassword" type="password" value={userForm.password} onChange={(event) => setUserForm((current) => ({ ...current, password: event.target.value }))} />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="userPasswordConfirmation">Confirmar senha</label>
                    <input
                      id="userPasswordConfirmation"
                      type="password"
                      value={userForm.passwordConfirmation}
                      onChange={(event) => setUserForm((current) => ({ ...current, passwordConfirmation: event.target.value }))}
                    />
                  </div>
                </div>

                <div className={styles.actions}>
                  <button className={styles.primaryButton} disabled={isPending} type="submit">
                    {isPending ? "Salvando..." : editingUserId ? "Atualizar usuario" : "Criar usuario"}
                  </button>
                  <button className={styles.ghostButton} type="button" onClick={resetUserForm}>
                    Limpar formulario
                  </button>
                </div>
              </form>
            </div>
          </div>

          <aside className={styles.previewColumn}>
            <div className={styles.subsectionCard}>
              <div className={styles.subsectionHead}>
                <div>
                  <h3>Usuarios administrativos</h3>
                  <p>Visualize status de segundo fator e gerencie quem acessa o painel.</p>
                </div>
              </div>

              <div className={styles.stackList}>
                {adminUsers.map((user) => (
                  <article key={user.id} className={styles.rowCard}>
                    <div className={styles.rowCardBody}>
                      <strong>{user.name}</strong>
                      <span>{user.email}</span>
                      <small>2FA: {user.two_factor_enabled ? "ativo" : "inativo"}</small>
                    </div>
                    <div className={styles.rowActions}>
                      <button className={styles.linkButton} type="button" onClick={() => startEditUser(user)}>
                        Editar
                      </button>
                      <button className={styles.dangerButton} type="button" onClick={() => void handleDeleteUser(user.id)} disabled={storedUser?.id === user.id}>
                        Excluir
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </section>
    );
  }

  function renderCommentsWorkspace() {
    return (
      <section className={styles.workspaceSection}>
        <div className={styles.sectionHead}>
          <div>
            <span className={styles.eyebrow}>Comentarios</span>
            <h2>Moderacao concentrada em lista ampla</h2>
            <p>Use a largura extra da tela para ler melhor o contexto do comentario antes de remover.</p>
          </div>
        </div>

        <div className={styles.subsectionCard}>
          <div className={styles.stackList}>
            {comments.map((comment) => (
              <article key={comment.id} className={styles.articleCard}>
                <div className={styles.articleHeader}>
                  <h3>{comment.author?.name ?? "Leitor"}</h3>
                  <span className={styles.status}>{formatDate(comment.created_at)}</span>
                </div>
                <p className={styles.articleMeta}>
                  Artigo: <strong>{comment.article?.title ?? "Sem titulo"}</strong>
                </p>
                <p className={styles.articleBody}>{comment.body}</p>
                <div className={styles.rowActions}>
                  <button className={styles.dangerButton} type="button" onClick={() => void handleDeleteComment(comment.id)}>
                    Excluir comentario
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    );
  }

  function renderContactsWorkspace() {
    return (
      <section className={styles.workspaceSection}>
        <div className={styles.sectionHead}>
          <div>
            <span className={styles.eyebrow}>Contato</span>
            <h2>Mensagens recebidas pelo formulário público</h2>
            <p>As submissões chegam pela API do site e ficam disponíveis apenas para os administradores.</p>
          </div>
        </div>

        <div className={styles.subsectionCard}>
          <div className={styles.stackList}>
            {contactMessages.length === 0 ? (
              <div className={styles.tip}>Ainda não há mensagens de contato registradas.</div>
            ) : (
              contactMessages.map((messageItem) => (
                <article key={messageItem.id} className={styles.articleCard}>
                  <div className={styles.articleHeader}>
                    <h3>{messageItem.subject}</h3>
                    <span className={styles.status}>{formatDate(messageItem.created_at)}</span>
                  </div>
                  <p className={styles.articleMeta}>
                    {messageItem.name} · {messageItem.email}
                  </p>
                  <p className={styles.articleBody}>{messageItem.message}</p>
                </article>
              ))
            )}
          </div>
        </div>
      </section>
    );
  }

  function renderSecurityWorkspace() {
    return (
      <section className={styles.workspaceSection}>
        <div className={styles.sectionHead}>
          <div>
            <span className={styles.eyebrow}>Seguranca</span>
            <h2>Segundo fator administrativo</h2>
            <p>Ative o TOTP e use o painel da direita para confirmar o codigo sem comprimir os controles.</p>
          </div>
        </div>

        <div className={styles.workspaceSplit}>
          <div className={styles.editorColumn}>
            <div className={styles.subsectionCard}>
              <div className={styles.subsectionHead}>
                <div>
                  <h3>Status atual</h3>
                  <p>O segundo fator protege o painel mesmo se a senha for descoberta.</p>
                </div>
              </div>

              <div className={styles.securityStatus}>
                <div className={styles.stat}>
                  <span className={styles.statLabel}>2FA</span>
                  <strong className={styles.statValue}>{twoFactorState?.enabled ? "Ativo" : "Inativo"}</strong>
                </div>
                <div className={styles.stat}>
                  <span className={styles.statLabel}>Chave</span>
                  <strong className={styles.statValue}>{twoFactorState?.has_secret ? "Gerada" : "Nao gerada"}</strong>
                </div>
              </div>

              <div className={styles.actions}>
                <button className={styles.primaryButton} type="button" disabled={isPending} onClick={() => void handleStartTwoFactor()}>
                  {twoFactorState?.has_secret ? "Gerar nova chave" : "Iniciar configuracao"}
                </button>
                {twoFactorState?.enabled ? (
                  <button className={styles.dangerButton} type="button" disabled={isPending} onClick={() => void handleDisableTwoFactor()}>
                    Desativar 2FA
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          <aside className={styles.previewColumn}>
            <div className={styles.subsectionCard}>
              <div className={styles.subsectionHead}>
                <div>
                  <h3>Confirmacao</h3>
                  <p>Se a chave ja foi gerada, valide com o codigo do autenticador.</p>
                </div>
              </div>

              {twoFactorState?.secret ? (
                <>
                  <div className={styles.tip}>
                    <strong>Chave secreta:</strong> {twoFactorState.secret}
                  </div>
                  {twoFactorState.otpauth_url ? (
                    <div className={styles.tip}>
                      <strong>URI:</strong> <span className={styles.uriBreak}>{twoFactorState.otpauth_url}</span>
                    </div>
                  ) : null}
                </>
              ) : null}

              <form className={styles.form} onSubmit={handleConfirmTwoFactor}>
                <div className={styles.field}>
                  <label htmlFor="twoFactorCode">Codigo de 6 digitos</label>
                  <input
                    id="twoFactorCode"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="000000"
                    value={twoFactorForm.code}
                    onChange={(event) => setTwoFactorForm({ code: event.target.value.replace(/\D/g, "").slice(0, 6) })}
                  />
                </div>
                <button className={styles.primaryButton} disabled={isPending || !twoFactorState?.has_secret} type="submit">
                  Confirmar segundo fator
                </button>
              </form>
            </div>
          </aside>
        </div>
      </section>
    );
  }

  function renderWorkspace() {
    if (activeSection === "analytics") return renderAnalyticsWorkspace();
    if (activeSection === "pages") return renderPagesWorkspace();
    if (activeSection === "files") return renderFilesWorkspace();
    if (activeSection === "articles") return renderArticlesWorkspace();
    if (activeSection === "users") return renderUsersWorkspace();
    if (activeSection === "comments") return renderCommentsWorkspace();
    if (activeSection === "contacts") return renderContactsWorkspace();
    return renderSecurityWorkspace();
  }

  if (!token) {
    return null;
  }

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <section className={styles.hero}>
          <div className={styles.topbar}>
            <div>
              <span className={styles.eyebrow}>Painel administrativo</span>
              <h1 className={styles.title}>Gerencie o portal com uma navegacao lateral mais organizada.</h1>
              <p className={styles.subtitle}>O menu fica a esquerda e o lado direito vira uma bancada de trabalho mais larga para editar, revisar e publicar.</p>
            </div>
            <div className={styles.navActions}>
              <Link className={styles.ghostButton} to="/" target="_blank" rel="noreferrer">
                Ver site
              </Link>
              <button className={styles.secondaryButton} type="button" onClick={handleLogout}>
                Sair
              </button>
            </div>
          </div>

          <div className={styles.heroStats}>
            <div className={styles.stat}>
              <span className={styles.statLabel}>Acessos</span>
              <strong className={styles.statValue}>{analytics?.overview.total_views ?? 0}</strong>
            </div>
            <div className={styles.stat}>
              <span className={styles.statLabel}>Paginas</span>
              <strong className={styles.statValue}>{sitePages.length}</strong>
            </div>
            <div className={styles.stat}>
              <span className={styles.statLabel}>Artigos</span>
              <strong className={styles.statValue}>{articles.length}</strong>
            </div>
            <div className={styles.stat}>
              <span className={styles.statLabel}>Arquivos</span>
              <strong className={styles.statValue}>{siteAssets.length}</strong>
            </div>
            <div className={styles.stat}>
              <span className={styles.statLabel}>Usuarios</span>
              <strong className={styles.statValue}>{adminUsers.length}</strong>
            </div>
            <div className={styles.stat}>
              <span className={styles.statLabel}>Comentarios</span>
              <strong className={styles.statValue}>{comments.length}</strong>
            </div>
            <div className={styles.stat}>
              <span className={styles.statLabel}>Contatos</span>
              <strong className={styles.statValue}>{contactMessages.length}</strong>
            </div>
          </div>
        </section>

        {message ? <div className={styles.success}>{message}</div> : null}
        {errorMessage ? <div className={styles.error}>{errorMessage}</div> : null}

        <section className={styles.dashboardLayout}>
          <aside className={styles.sidebar}>
            <div className={styles.sidebarSection}>
              <span className={styles.sidebarTitle}>Administracao</span>
              {renderSidebarButton("analytics", "Metricas", "Visitantes, acessos e tendencias", analytics?.overview.total_views)}
              {renderSidebarButton("pages", "Paginas", "HTML, CSS, menu e preview", sitePages.length)}
              {renderSidebarButton("files", "Arquivos", "Biblioteca para reutilizacao no site", siteAssets.length)}
              {renderSidebarButton("articles", "Artigos", "Publicar, editar e revisar", articles.length)}
              {renderSidebarButton("users", "Usuarios", "Acessos administrativos", adminUsers.length)}
              {renderSidebarButton("comments", "Comentarios", "Moderacao do site", comments.length)}
              {renderSidebarButton("contacts", "Contato", "Mensagens enviadas pelo site", contactMessages.length)}
              {renderSidebarButton("security", "Seguranca", "Segundo fator e protecao")}
            </div>

            <div className={styles.sidebarSection}>
              <span className={styles.sidebarTitle}>Sessao</span>
              <div className={styles.profileCard}>
                <strong>{storedUser?.name ?? "Administrador"}</strong>
                <span>{storedUser?.email ?? ""}</span>
                <small>2FA: {storedUser?.two_factor_enabled ? "ativo" : "inativo"}</small>
              </div>
            </div>
          </aside>

          <div className={styles.workspace}>{renderWorkspace()}</div>
        </section>
      </div>
    </main>
  );
}
