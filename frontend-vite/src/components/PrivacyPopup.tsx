import { useMemo, useState } from "react";
import styles from "./PrivacyPopup.module.css";
import {
  type CookieConsentLevel,
  getStoredCookieConsent,
  persistCookieConsent,
} from "../lib/privacyConsent";

function getConsentLabel(consent: CookieConsentLevel | null) {
  if (consent === "analytics") {
    return "Você aceitou cookies essenciais e analíticos.";
  }

  if (consent === "essential") {
    return "Você optou por manter apenas cookies e armazenamento essenciais.";
  }

  return "Você ainda não definiu sua preferência de cookies.";
}

export function PrivacyPopup() {
  const [consent, setConsent] = useState<CookieConsentLevel | null>(() => getStoredCookieConsent());
  const [isOpen, setIsOpen] = useState(false);

  const consentLabel = useMemo(() => getConsentLabel(consent), [consent]);

  function handleChoice(level: CookieConsentLevel) {
    persistCookieConsent(level);
    setConsent(level);
    setIsOpen(false);
  }

  return (
    <>
      {!consent ? (
        <aside className={styles.banner} aria-label="Aviso de privacidade e cookies">
          <span className={styles.eyebrow}>Privacidade e cookies</span>
          <h2>O site usa cookies e armazenamento local apenas para sessão e, com sua permissão, métricas de acesso.</h2>
          <p>
            Os dados coletados hoje se limitam a autenticação administrativa, comentários com Google, mensagens enviadas pelo formulário de contato
            e métricas básicas de navegação. Você pode continuar só com o essencial ou liberar também a medição analítica.
          </p>
          <div className={styles.bannerActions}>
            <button className={styles.primaryButton} type="button" onClick={() => handleChoice("analytics")}>
              Aceitar analíticos
            </button>
            <button className={styles.ghostButton} type="button" onClick={() => handleChoice("essential")}>
              Usar apenas essenciais
            </button>
            <button className={styles.secondaryButton} type="button" onClick={() => setIsOpen(true)}>
              Ler política
            </button>
          </div>
        </aside>
      ) : null}

      <button className={styles.trigger} type="button" onClick={() => setIsOpen(true)}>
        Privacidade e cookies
      </button>

      {isOpen ? (
        <div className={styles.overlay} role="dialog" aria-modal="true" aria-label="Política de privacidade e cookies">
          <div className={styles.modalCard}>
            <span className={styles.eyebrow}>Política do site</span>
            <h2>Privacidade e cookies do estudantedeti</h2>
            <p>
              Este aviso foi montado com base no que o site realmente coleta hoje. O objetivo é explicar, em linguagem direta, quais dados entram no
              sistema, para que eles são usados e quais armazenamentos locais podem ser gravados no navegador.
            </p>

            <div className={styles.status}>{consentLabel}</div>

            <div className={styles.sectionList}>
              <section className={styles.section}>
                <h3>1. Dados coletados em navegação e métricas</h3>
                <ul>
                  <li>Se você aceitar cookies analíticos, o site gera um identificador local anônimo no navegador para contar visitantes recorrentes.</li>
                  <li>Com essa permissão, o sistema registra página visitada, título da página, caminho acessado, referenciador, data/hora e hash do IP.</li>
                  <li>Esses dados são usados apenas para métricas internas do portal, como páginas mais acessadas e evolução diária de visitas.</li>
                  <li>Se você escolher apenas o essencial, a identificação analítica local deixa de ser usada.</li>
                </ul>
              </section>

              <section className={styles.section}>
                <h3>2. Dados de autenticação e comentários</h3>
                <ul>
                  <li>Administradores usam cookies de sessão para permanecer autenticados no painel administrativo.</li>
                  <li>Leitores que comentam com Google podem ter cookies de sessão local do site para manter o login de comentários por até 7 dias.</li>
                  <li>Nos comentários, o sistema usa os dados fornecidos pelo Google e já validados pela plataforma, como nome, e-mail, identificador Google e avatar.</li>
                  <li>Os comentários publicados ficam visíveis publicamente junto ao nome do autor.</li>
                </ul>
              </section>

              <section className={styles.section}>
                <h3>3. Dados enviados no formulário de contato</h3>
                <ul>
                  <li>Quando você usa a página de contato, o site armazena nome, e-mail, assunto e mensagem.</li>
                  <li>Para segurança e prevenção a abuso, também são registrados hash do IP, user agent e referenciador da solicitação.</li>
                  <li>Essas informações ficam restritas à área administrativa do site e são usadas para responder mensagens e revisar possíveis abusos.</li>
                </ul>
              </section>

              <section className={styles.section}>
                <h3>4. Cookies e armazenamento local usados hoje</h3>
                <ul>
                  <li><strong>Essenciais:</strong> cookies de autenticação do painel administrativo e da área de comentários do site.</li>
                  <li><strong>Preferências:</strong> armazenamento local da sua escolha de privacidade e cookies.</li>
                  <li><strong>Analíticos:</strong> identificador local de visitante usado nas métricas internas, somente se você aceitar essa categoria.</li>
                  <li>O site não usa hoje cookies de publicidade comportamental nem venda de dados a anunciantes.</li>
                </ul>
              </section>

              <section className={styles.section}>
                <h3>5. Como alterar sua escolha</h3>
                <p>
                  Você pode reabrir este popup a qualquer momento pelo botão “Privacidade e cookies” e trocar sua preferência entre somente essenciais
                  ou essenciais + analíticos.
                </p>
                <div className={styles.choiceRow}>
                  <button className={styles.primaryButton} type="button" onClick={() => handleChoice("analytics")}>
                    Aceitar analíticos
                  </button>
                  <button className={styles.ghostButton} type="button" onClick={() => handleChoice("essential")}>
                    Manter só essenciais
                  </button>
                </div>
              </section>
            </div>

            <div className={styles.modalActions}>
              <button className={styles.secondaryButton} type="button" onClick={() => setIsOpen(false)}>
                Fechar
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
