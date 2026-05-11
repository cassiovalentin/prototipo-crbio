"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState, useTransition } from "react";
import styles from "./AuthPage.module.css";
import { apiRequest, getErrorMessage, User } from "@/lib/api";
import { getStoredToken, persistSession } from "@/lib/session";

type AuthMode = "login" | "register";

const defaultForm = {
  name: "",
  email: "",
  password: "",
  passwordConfirmation: "",
};

type AuthPageProps = {
  mode: AuthMode;
};

export function AuthPage({ mode }: AuthPageProps) {
  const router = useRouter();
  const [form, setForm] = useState(defaultForm);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (getStoredToken()) {
      router.replace("/dashboard");
    }
  }, [router]);

  const isRegister = mode === "register";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setErrorMessage("");

    startTransition(async () => {
      try {
        const response = await apiRequest<{ message: string; token: string; user: User }>(
          isRegister ? "/register" : "/login",
          {
            method: "POST",
            body: JSON.stringify(
              isRegister
                ? {
                    name: form.name,
                    email: form.email,
                    password: form.password,
                    password_confirmation: form.passwordConfirmation,
                  }
                : {
                    email: form.email,
                    password: form.password,
                  },
            ),
          },
        );

        persistSession(response.user, response.token);
        setMessage(response.message);
        setForm(defaultForm);
        const nextPath =
          typeof window !== "undefined"
            ? new URLSearchParams(window.location.search).get("redirect")
            : null;

        router.push(nextPath || "/dashboard");
      } catch (error) {
        setErrorMessage(getErrorMessage(error));
      }
    });
  }

  return (
    <main className={styles.page}>
      <div className={styles.frame}>
        <section className={styles.hero}>
          <span className={styles.eyebrow}>Painel editorial</span>
          <h2 className={styles.title}>
            {isRegister ? "Crie sua conta para publicar." : "Entre e volte ao seu dashboard."}
          </h2>
          <p className={styles.subtitle}>
            O front em Next.js conversa com a API Laravel para autenticar usuarios e
            manter o fluxo de artigos organizado em paginas separadas.
          </p>

          <div className={styles.stats}>
            <div className={styles.stat}>
              <span className={styles.statLabel}>Rotas</span>
              <strong className={styles.statValue}>/login</strong>
            </div>
            <div className={styles.stat}>
              <span className={styles.statLabel}>Cadastro</span>
              <strong className={styles.statValue}>/register</strong>
            </div>
            <div className={styles.stat}>
              <span className={styles.statLabel}>Painel</span>
              <strong className={styles.statValue}>/dashboard</strong>
            </div>
            <div className={styles.stat}>
              <span className={styles.statLabel}>Back-end</span>
              <strong className={styles.statValue}>Laravel</strong>
            </div>
          </div>
        </section>

        <section className={styles.card}>
          <div className={styles.header}>
            <h1>{isRegister ? "Cadastro" : "Login"}</h1>
            <p>
              {isRegister
                ? "Preencha seus dados para criar um usuario e ja receber o token de acesso."
                : "Use seu e-mail e senha para acessar o painel de artigos."}
            </p>
          </div>

          <form className={styles.form} onSubmit={handleSubmit}>
            {isRegister ? (
              <div className={styles.field}>
                <label htmlFor="name">Nome</label>
                <input
                  id="name"
                  onChange={(event) =>
                    setForm((current) => ({ ...current, name: event.target.value }))
                  }
                  placeholder="Seu nome"
                  value={form.name}
                />
              </div>
            ) : null}

            <div className={styles.field}>
              <label htmlFor="email">E-mail</label>
              <input
                id="email"
                onChange={(event) =>
                  setForm((current) => ({ ...current, email: event.target.value }))
                }
                placeholder="voce@exemplo.com"
                type="email"
                value={form.email}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="password">Senha</label>
              <input
                id="password"
                onChange={(event) =>
                  setForm((current) => ({ ...current, password: event.target.value }))
                }
                placeholder="Sua senha"
                type="password"
                value={form.password}
              />
            </div>

            {isRegister ? (
              <div className={styles.field}>
                <label htmlFor="passwordConfirmation">Confirmar senha</label>
                <input
                  id="passwordConfirmation"
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      passwordConfirmation: event.target.value,
                    }))
                  }
                  placeholder="Repita a senha"
                  type="password"
                  value={form.passwordConfirmation}
                />
              </div>
            ) : null}

            <button className={styles.primaryButton} disabled={isPending} type="submit">
              {isPending ? "Enviando..." : isRegister ? "Criar conta" : "Entrar"}
            </button>
          </form>

          {message ? <div className={styles.message}>{message}</div> : null}
          {errorMessage ? <div className={styles.error}>{errorMessage}</div> : null}

          <div className={styles.links}>
            <span>{isRegister ? "Ja tem conta?" : "Ainda nao tem conta?"}</span>
            <Link className={styles.link} href={isRegister ? "/login" : "/register"}>
              {isRegister ? "Ir para login" : "Criar cadastro"}
            </Link>
          </div>

          <Link className={styles.ghostButton} href="/dashboard">
            Ir para dashboard
          </Link>

          <p className={styles.tip}>
            A sessao fica salva em cookies do navegador e o middleware protege o dashboard.
          </p>
        </section>
      </div>
    </main>
  );
}
