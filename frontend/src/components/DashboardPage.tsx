"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FormEvent,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
  useTransition,
} from "react";
import styles from "./DashboardPage.module.css";
import {
  apiRequest,
  API_URL,
  Article,
  defaultArticleForm,
  formatDate,
  getErrorMessage,
  User,
} from "@/lib/api";
import { clearSession, getStoredToken, getStoredUser } from "@/lib/session";

export function DashboardPage() {
  const router = useRouter();
  const [articleForm, setArticleForm] = useState(defaultArticleForm);
  const [editingArticleId, setEditingArticleId] = useState<number | null>(null);
  const [articles, setArticles] = useState<Article[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState("");
  const [search, setSearch] = useState("");
  const [articleMessage, setArticleMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isBooting, setIsBooting] = useState(true);
  const [isLoadingArticles, setIsLoadingArticles] = useState(true);
  const [isAuthPending, startAuthTransition] = useTransition();
  const [isArticlePending, startArticleTransition] = useTransition();
  const deferredSearch = useDeferredValue(search);

  useEffect(() => {
    const savedToken = getStoredToken();
    const savedUser = getStoredUser();

    if (!savedToken || !savedUser) {
      clearSession();
      router.replace("/login");
      return;
    }

    setToken(savedToken);
    setUser(savedUser);
    setIsBooting(false);
  }, [router]);

  useEffect(() => {
    if (!isBooting) {
      void loadArticles();
    }
  }, [isBooting]);

  const filteredArticles = useMemo(() => {
    const term = deferredSearch.trim().toLowerCase();

    if (!term) {
      return articles;
    }

    return articles.filter((article) =>
      [article.title, article.content, article.author?.name, article.author?.email]
        .filter(Boolean)
        .some((value) => value!.toLowerCase().includes(term)),
    );
  }, [articles, deferredSearch]);

  async function loadArticles() {
    try {
      setIsLoadingArticles(true);
      const data = await apiRequest<Article[]>("/articles");
      setArticles(data);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsLoadingArticles(false);
    }
  }

  async function handleLogout() {
    startAuthTransition(async () => {
      try {
        if (token) {
          await apiRequest<{ message: string }>(
            "/logout",
            {
              method: "POST",
            },
            token,
          );
        }
      } catch {
      } finally {
        clearSession();
        router.push("/login");
      }
    });
  }

  async function handleArticleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setArticleMessage("");
    setErrorMessage("");

    startArticleTransition(async () => {
      try {
        const response = await apiRequest<{ message: string; article: Article }>(
          editingArticleId ? `/articles/${editingArticleId}` : "/articles",
          {
            method: editingArticleId ? "PUT" : "POST",
            body: JSON.stringify(articleForm),
          },
          token,
        );

        await loadArticles();
        setArticleForm(defaultArticleForm);
        setEditingArticleId(null);
        setArticleMessage(response.message);
      } catch (error) {
        const message = getErrorMessage(error);

        if (message.toLowerCase().includes("unauthenticated")) {
          clearSession();
          router.push("/login");
          return;
        }

        setErrorMessage(message);
      }
    });
  }

  function handleEdit(article: Article) {
    setEditingArticleId(article.id);
    setArticleForm({
      title: article.title,
      content: article.content,
    });
    setArticleMessage("");
    setErrorMessage("");
  }

  async function handleDelete(articleId: number) {
    setArticleMessage("");
    setErrorMessage("");

    startArticleTransition(async () => {
      try {
        const response = await apiRequest<{ message: string }>(
          `/articles/${articleId}`,
          {
            method: "DELETE",
          },
          token,
        );

        if (editingArticleId === articleId) {
          setEditingArticleId(null);
          setArticleForm(defaultArticleForm);
        }

        await loadArticles();
        setArticleMessage(response.message);
      } catch (error) {
        const message = getErrorMessage(error);

        if (message.toLowerCase().includes("unauthenticated")) {
          clearSession();
          router.push("/login");
          return;
        }

        setErrorMessage(message);
      }
    });
  }

  if (isBooting) {
    return (
      <main className={styles.loadingShell}>
        <div className={styles.loadingCard}>
          Carregando dashboard
          <span className={styles.loadingDot}>.</span>
        </div>
      </main>
    );
  }

  const myArticlesCount = user
    ? articles.filter((article) => article.user_id === user.id).length
    : 0;

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <section className={styles.hero}>
          <div className={styles.topbar}>
            <span className={styles.eyebrow}>Dashboard</span>
            <div className={styles.navActions}>
              <Link className={styles.linkButton} href="/login">
                Login
              </Link>
              <Link className={styles.linkButton} href="/register">
                Cadastro
              </Link>
              <button
                className={styles.secondaryButton}
                disabled={isAuthPending}
                onClick={handleLogout}
                type="button"
              >
                {isAuthPending ? "Saindo..." : "Sair"}
              </button>
            </div>
          </div>

          <div className={styles.heroContent}>
            <h1 className={styles.title}>Publique, gerencie e revise seus artigos.</h1>
            <p className={styles.subtitle}>
              Painel conectado ao back-end Laravel para criar, editar, consultar e excluir
              artigos do usuario autenticado.
            </p>
            <div className={styles.heroStats}>
              <div className={styles.stat}>
                <span className={styles.statLabel}>Usuario</span>
                <strong className={styles.statValue}>{user?.name ?? "Visitante"}</strong>
              </div>
              <div className={styles.stat}>
                <span className={styles.statLabel}>Artigos publicados</span>
                <strong className={styles.statValue}>{articles.length}</strong>
              </div>
              <div className={styles.stat}>
                <span className={styles.statLabel}>Seus artigos</span>
                <strong className={styles.statValue}>{myArticlesCount}</strong>
              </div>
            </div>
          </div>
        </section>

        <div className={styles.grid}>
          <aside className={styles.panel}>
            <section className={styles.userCard}>
              <div className={styles.userMeta}>
                <strong className={styles.userName}>{user?.name}</strong>
                <span className={styles.userEmail}>{user?.email}</span>
              </div>
              <div className={styles.tip}>
                Sua sessao de API usa cookies do navegador. Para trocar de conta, faca logout
                e entre novamente.
              </div>
            </section>

            <section>
              <div className={styles.sectionHead}>
                <div>
                  <h3>{editingArticleId ? "Editar artigo" : "Novo artigo"}</h3>
                  <p>Escreva, publique e atualize o conteudo sem sair do dashboard.</p>
                </div>
              </div>

              <form className={styles.form} onSubmit={handleArticleSubmit}>
                <div className={styles.field}>
                  <label htmlFor="title">Titulo</label>
                  <input
                    id="title"
                    onChange={(event) =>
                      setArticleForm((current) => ({ ...current, title: event.target.value }))
                    }
                    placeholder="Ex.: Guia pratico de APIs"
                    value={articleForm.title}
                  />
                </div>

                <div className={styles.field}>
                  <label htmlFor="content">Conteudo</label>
                  <textarea
                    id="content"
                    onChange={(event) =>
                      setArticleForm((current) => ({ ...current, content: event.target.value }))
                    }
                    placeholder="Escreva aqui o corpo do artigo..."
                    value={articleForm.content}
                  />
                </div>

                <div className={styles.actions}>
                  <button className={styles.primaryButton} disabled={isArticlePending} type="submit">
                    {isArticlePending
                      ? "Salvando..."
                      : editingArticleId
                        ? "Atualizar artigo"
                        : "Publicar artigo"}
                  </button>
                  {editingArticleId ? (
                    <button
                      className={styles.ghostButton}
                      onClick={() => {
                        setEditingArticleId(null);
                        setArticleForm(defaultArticleForm);
                      }}
                      type="button"
                    >
                      Cancelar edicao
                    </button>
                  ) : null}
                </div>
              </form>
            </section>

            {articleMessage ? <div className={styles.success}>{articleMessage}</div> : null}
            {errorMessage ? <div className={styles.error}>{errorMessage}</div> : null}

            <div className={styles.tip}>
              API esperada em <strong>{API_URL}</strong>. Ajuste `NEXT_PUBLIC_API_URL` se
              mudar a origem.
            </div>
          </aside>

          <section className={styles.feed}>
            <div className={styles.sectionHead}>
              <div>
                <h2>Mural de artigos</h2>
                <p>
                  Consulte a lista publica, filtre por titulo ou autor e edite apenas os
                  itens vinculados ao seu usuario.
                </p>
              </div>
              <button className={styles.ghostButton} onClick={() => void loadArticles()} type="button">
                Atualizar lista
              </button>
            </div>

            <div className={styles.toolbar}>
              <input
                className={styles.search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar por titulo, conteudo ou autor"
                value={search}
              />
              <div className={styles.status}>
                {isLoadingArticles ? (
                  <>
                    Carregando
                    <span className={styles.loadingDot}>.</span>
                  </>
                ) : (
                  `${filteredArticles.length} artigo(s) encontrados`
                )}
              </div>
            </div>

            <div className={styles.articles}>
              {!isLoadingArticles && filteredArticles.length === 0 ? (
                <div className={styles.empty}>
                  Nenhum artigo encontrado. Publique o primeiro texto pelo formulario ao lado.
                </div>
              ) : null}

              {filteredArticles.map((article) => {
                const isOwner = user?.id === article.user_id;

                return (
                  <article className={styles.article} key={article.id}>
                    <div className={styles.articleHeader}>
                      <div>
                        <h3>{article.title}</h3>
                      </div>
                      {isOwner ? <span className={styles.eyebrow}>Seu artigo</span> : null}
                    </div>

                    <div className={styles.articleMeta}>
                      <span>Autor: {article.author?.name ?? "Nao informado"}</span>
                      <span>Criado em {formatDate(article.created_at)}</span>
                      <span>Atualizado em {formatDate(article.updated_at)}</span>
                    </div>

                    <p className={styles.articleBody}>{article.content}</p>

                    {isOwner ? (
                      <div className={styles.articleActions}>
                        <button
                          className={styles.ghostButton}
                          onClick={() => handleEdit(article)}
                          type="button"
                        >
                          Editar
                        </button>
                        <button
                          className={styles.dangerButton}
                          disabled={isArticlePending}
                          onClick={() => void handleDelete(article.id)}
                          type="button"
                        >
                          Excluir
                        </button>
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
