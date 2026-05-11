import { useEffect, useState, useTransition } from "react";
import type { FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import styles from "./AuthPage.module.css";
import { apiRequest, getErrorMessage } from "../lib/api";
import type { User } from "../lib/api";
import { getStoredToken, persistSession } from "../lib/session";

type AuthMode = "login" | "register";

const defaultForm = {
  name: "",
  email: "",
  password: "",
  passwordConfirmation: "",
};

const defaultTwoFactorForm = {
  code: "",
  challengeToken: "",
};

type LoginResponse = {
  message: string;
  token?: string;
  user?: User;
  requires_two_factor?: boolean;
  challenge_token?: string;
};

export function AuthPage({ mode }: { mode: AuthMode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState(defaultForm);
  const [twoFactorForm, setTwoFactorForm] = useState(defaultTwoFactorForm);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isPending, startTransition] = useTransition();
  const isRegister = mode === "register";
  const token = getStoredToken();
  const needsTwoFactor = !isRegister && Boolean(twoFactorForm.challengeToken);

  useEffect(() => {
    if (!isRegister && token) {
      navigate("/app/dashboard", { replace: true });
    }
  }, [isRegister, navigate, token]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setErrorMessage("");

    startTransition(async () => {
      try {
        if (needsTwoFactor) {
          const response = await apiRequest<{ message: string; token: string; user: User }>(
            "/login/2fa",
            {
              method: "POST",
              body: JSON.stringify({
                challenge_token: twoFactorForm.challengeToken,
                code: twoFactorForm.code,
              }),
            },
          );

          persistSession(response.user, response.token);
          setMessage(response.message);
          const redirect = new URLSearchParams(location.search).get("redirect");
          navigate(redirect || "/app/dashboard", { replace: true });
          return;
        }

        const response = await apiRequest<LoginResponse>(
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
          isRegister ? token : undefined,
        );

        setMessage(response.message);

        if (isRegister) {
          navigate("/app/dashboard", { replace: true });
          return;
        }

        if (response.requires_two_factor && response.challenge_token) {
          setTwoFactorForm({
            code: "",
            challengeToken: response.challenge_token,
          });
          return;
        }

        if (!response.token || !response.user) {
          throw new Error("Nao foi possivel iniciar a sessao.");
        }

        persistSession(response.user, response.token);
        const redirect = new URLSearchParams(location.search).get("redirect");
        navigate(redirect || "/app/dashboard", { replace: true });
      } catch (error) {
        setErrorMessage(getErrorMessage(error));
      }
    });
  }

  function handleBackToCredentials() {
    setTwoFactorForm(defaultTwoFactorForm);
    setMessage("");
    setErrorMessage("");
  }

  return (
    <main className={styles.page}>
      <div className={styles.frame}>
        <section className={styles.hero}>
          <span className={styles.eyebrow}>Painel privado</span>
          <h2 className={styles.title}>
            {isRegister ? "Crie um novo usuario sem sair da sua sessao." : needsTwoFactor ? "Confirme o segundo fator para concluir o acesso." : "Entre para acessar a area administrativa."}
          </h2>
          <p className={styles.subtitle}>
            {isRegister
              ? "O cadastro continua restrito ao painel e o novo acesso ja nasce pronto para receber segundo fator."
              : needsTwoFactor
                ? "Use o codigo de 6 digitos do seu aplicativo autenticador. Esse passo protege o painel mesmo que a senha seja descoberta."
                : "O login administrativo usa e-mail, senha e, quando habilitado, um segundo fator com aplicativo autenticador."}
          </p>
          <div className={styles.stats}>
            <div className={styles.stat}>
              <span className={styles.statLabel}>Acesso</span>
              <strong className={styles.statValue}>Seguro</strong>
            </div>
            <div className={styles.stat}>
              <span className={styles.statLabel}>2FA</span>
              <strong className={styles.statValue}>TOTP</strong>
            </div>
            <div className={styles.stat}>
              <span className={styles.statLabel}>Painel</span>
              <strong className={styles.statValue}>Privado</strong>
            </div>
            <div className={styles.stat}>
              <span className={styles.statLabel}>Sessao</span>
              <strong className={styles.statValue}>Laravel</strong>
            </div>
          </div>
        </section>

        <section className={styles.card}>
          <div className={styles.header}>
            <h1>{isRegister ? "Cadastro" : needsTwoFactor ? "Segundo fator" : "Login"}</h1>
            <p>
              {isRegister
                ? "Cadastre um novo usuario para o painel."
                : needsTwoFactor
                  ? "Digite o codigo gerado no seu autenticador."
                  : "Entre com seu e-mail e senha."}
            </p>
          </div>

          <form className={styles.form} onSubmit={handleSubmit}>
            {isRegister ? (
              <div className={styles.field}>
                <label htmlFor="name">Nome</label>
                <input id="name" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
              </div>
            ) : null}

            {!needsTwoFactor ? (
              <>
                <div className={styles.field}>
                  <label htmlFor="email">E-mail</label>
                  <input id="email" type="email" value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} />
                </div>
                <div className={styles.field}>
                  <label htmlFor="password">Senha</label>
                  <input id="password" type="password" value={form.password} onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))} />
                </div>
              </>
            ) : (
              <div className={styles.field}>
                <label htmlFor="twoFactorCode">Codigo do autenticador</label>
                <input
                  id="twoFactorCode"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="000000"
                  value={twoFactorForm.code}
                  onChange={(event) => setTwoFactorForm((current) => ({ ...current, code: event.target.value.replace(/\D/g, "").slice(0, 6) }))}
                />
              </div>
            )}

            {isRegister ? (
              <div className={styles.field}>
                <label htmlFor="passwordConfirmation">Confirmar senha</label>
                <input id="passwordConfirmation" type="password" value={form.passwordConfirmation} onChange={(event) => setForm((current) => ({ ...current, passwordConfirmation: event.target.value }))} />
              </div>
            ) : null}

            <button className={styles.primaryButton} disabled={isPending} type="submit">
              {isPending ? "Enviando..." : isRegister ? "Criar conta" : needsTwoFactor ? "Validar e entrar" : "Entrar"}
            </button>

            {needsTwoFactor ? (
              <button className={styles.ghostButton} type="button" onClick={handleBackToCredentials}>
                Voltar para e-mail e senha
              </button>
            ) : null}
          </form>

          {message ? <div className={styles.message}>{message}</div> : null}
          {errorMessage ? <div className={styles.error}>{errorMessage}</div> : null}

          {needsTwoFactor ? (
            <p className={styles.tip}>
              Se voce perdeu o autenticador, sera preciso entrar com uma sessao admin ja aberta e reconfigurar o segundo fator no painel.
            </p>
          ) : null}

          <div className={styles.links}>
            <span>{isRegister ? "Concluiu o cadastro?" : "Precisa voltar ao site?"}</span>
            <Link className={styles.link} to={isRegister ? "/app/dashboard" : "/"}>
              {isRegister ? "Voltar ao dashboard" : "Voltar para a home"}
            </Link>
          </div>

          <Link className={styles.ghostButton} to={isRegister ? "/app/dashboard" : "/"}>
            {isRegister ? "Ir para dashboard" : "Ir para a home"}
          </Link>
        </section>
      </div>
    </main>
  );
}
