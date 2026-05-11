import { useEffect, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import styles from "./ShowcasePage.module.css";
import channelLogo from "../assets/channel-logo.svg";
import { AccessibilityToolbar } from "./AccessibilityToolbar";
import { apiRequest, buildSitePagePath, getErrorMessage } from "../lib/api";
import { trackPageView } from "../lib/analytics";
import { containsSuspiciousPayload, createMathCaptcha, isValidEmail, sanitizePlainText } from "../lib/inputSecurity";
import { useFontScale } from "../lib/useFontScale";
import { useHighContrast } from "../lib/useHighContrast";

const CHANNEL_URL = "https://www.youtube.com/@umestudantedeti9072";

const initialForm = {
  name: "",
  email: "",
  subject: "",
  message: "",
  website: "",
};

export function ContactPage() {
  const location = useLocation();
  const [form, setForm] = useState(initialForm);
  const [captcha, setCaptcha] = useState(() => createMathCaptcha());
  const [captchaAnswer, setCaptchaAnswer] = useState("");
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { isHighContrast, toggleHighContrast } = useHighContrast();
  const { fontScale, increaseFont, decreaseFont, resetFont, canIncreaseFont, canDecreaseFont, isDefaultFont } = useFontScale();

  useEffect(() => {
    document.title = "Contato | Estudante de TI";
    const meta = document.querySelector('meta[name="description"]');
    if (meta) {
      meta.setAttribute("content", "Página de contato do estudantedeti para conversas sobre conteúdos, parcerias e projetos.");
    }

    void trackPageView({
      pageType: "site_page",
      pageKey: "contato",
      pageTitle: "Contato",
      path: "/contato",
    });
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    const payload = {
      name: sanitizePlainText(form.name),
      email: form.email.trim(),
      subject: sanitizePlainText(form.subject),
      message: sanitizePlainText(form.message),
      website: form.website,
      form_started_at: startedAt,
    };

    if (payload.website.trim() !== "") {
      setErrorMessage("Não foi possível validar o envio.");
      return;
    }

    if (!payload.name || payload.name.length < 2 || !payload.subject || payload.subject.length < 3 || !payload.message || payload.message.length < 10) {
      setErrorMessage("Preencha nome, assunto e mensagem com informações suficientes.");
      return;
    }

    if (!isValidEmail(payload.email)) {
      setErrorMessage("Informe um e-mail válido.");
      return;
    }

    if (containsSuspiciousPayload(`${payload.name} ${payload.subject} ${payload.message}`)) {
      setErrorMessage("O texto informado contém padrões bloqueados por segurança.");
      return;
    }

    if (Number(captchaAnswer) !== captcha.answer) {
      setErrorMessage("Resolva corretamente a verificação antirobô.");
      setCaptcha(createMathCaptcha());
      setCaptchaAnswer("");
      return;
    }

    try {
      setIsSubmitting(true);
      const response = await apiRequest<{ message: string }>("/contact-messages", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      setSuccessMessage(response.message);
      setForm(initialForm);
      setCaptcha(createMathCaptcha());
      setCaptchaAnswer("");
      setStartedAt(Date.now());
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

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
            aria-controls="contact-navigation"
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
            id="contact-navigation"
            aria-label="Navegacao principal"
          >
            <Link aria-current={location.pathname === "/" ? "page" : undefined} className={styles.navLink} onClick={() => setIsMobileMenuOpen(false)} to="/">Início</Link>
            <Link aria-current={location.pathname === buildSitePagePath("sobre") ? "page" : undefined} className={styles.navLink} onClick={() => setIsMobileMenuOpen(false)} to={buildSitePagePath("sobre")}>Sobre</Link>
            <Link aria-current={location.pathname === buildSitePagePath("youtube") ? "page" : undefined} className={styles.navLink} onClick={() => setIsMobileMenuOpen(false)} to={buildSitePagePath("youtube")}>YouTube</Link>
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

        

        <section className={styles.content} id="conteudo-principal" tabIndex={-1}>
          <div className={styles.contactLayout}>
            <article aria-labelledby="contact-page-title" className={styles.contactCard}>
              <span className={styles.eyebrow}>Formulário</span>
              <h1 className={styles.sectionTitle} id="contact-page-title">Escreva sua mensagem</h1>
              <p className={styles.cardText}>
                Preencha os campos abaixo e clique apenas em enviar. A mensagem será armazenada com segurança no painel administrativo.
              </p>

              <form aria-describedby="contact-page-title" className={styles.contactForm} onSubmit={handleSubmit}>
                <div className={styles.contactField}>
                  <label htmlFor="contactName">Nome</label>
                  <input id="contactName" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
                </div>

                <div className={styles.contactField}>
                  <label htmlFor="contactEmail">E-mail</label>
                  <input id="contactEmail" type="email" value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} />
                </div>

                <div className={styles.contactField}>
                  <label htmlFor="contactSubject">Assunto</label>
                  <input id="contactSubject" value={form.subject} onChange={(event) => setForm((current) => ({ ...current, subject: event.target.value }))} />
                </div>

                <div className={styles.contactField}>
                  <label htmlFor="contactMessage">Mensagem</label>
                  <textarea
                    id="contactMessage"
                    value={form.message}
                    onChange={(event) => setForm((current) => ({ ...current, message: event.target.value }))}
                    placeholder="Conte um pouco sobre o contexto do seu contato."
                  />
                </div>

                <div className={styles.honeypotField} aria-hidden="true">
                  <label htmlFor="contactWebsite">Deixe este campo em branco</label>
                  <input id="contactWebsite" tabIndex={-1} autoComplete="off" value={form.website} onChange={(event) => setForm((current) => ({ ...current, website: event.target.value }))} />
                </div>

                <div className={styles.contactField}>
                  <label htmlFor="contactCaptcha">Quanto é {captcha.left} + {captcha.right}?</label>
                  <input id="contactCaptcha" inputMode="numeric" value={captchaAnswer} onChange={(event) => setCaptchaAnswer(event.target.value.replace(/\D/g, "").slice(0, 2))} />
                </div>

                {successMessage ? <div className={styles.successBox} role="status" aria-live="polite">{successMessage}</div> : null}
                {errorMessage ? <div className={styles.errorBox} role="alert">{errorMessage}</div> : null}

                <div className={styles.contactActions}>
                  <button className={styles.primaryButton} disabled={isSubmitting} type="submit">
                    {isSubmitting ? "Enviando..." : "Enviar"}
                  </button>
                </div>
              </form>
            </article>

            <aside className={styles.contactSidebar}>
              <article className={styles.textCard}>
                <span className={styles.eyebrow}>Privacidade</span>
                <h3 className={styles.cardTitle}>Canal protegido</h3>
                
              </article>

              <article className={styles.textCard}>
                <span className={styles.eyebrow}>Atalhos</span>
                <div className={styles.list}>
                  <Link className={styles.navLink} to="/">Voltar para a home</Link>
                  <Link className={styles.navLink} to={buildSitePagePath("youtube")}>Ver o canal no portal</Link>
                  <Link className={styles.navLink} to={buildSitePagePath("sobre")}>Ler a página sobre</Link>
                </div>
              </article>
            </aside>
          </div>
        </section>

        <footer aria-label="Rodape do portal" className={styles.footer}>
         
          <div className={styles.nav}>
            <Link className={styles.ghostButton} to="/">Início</Link>
            <Link className={styles.ghostButton} to={buildSitePagePath("sobre")}>Sobre</Link>
            <Link className={styles.ghostButton} to={buildSitePagePath("youtube")}>YouTube</Link>
          </div>
        </footer>
      </div>
    </main>
  );
}
