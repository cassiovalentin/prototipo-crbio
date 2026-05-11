export type CookieConsentLevel = "essential" | "analytics";

const COOKIE_CONSENT_KEY = "estudantedeti_cookie_consent";
const ANALYTICS_VISITOR_KEY = "estudantedeti_visitor_id";
export const COOKIE_CONSENT_CHANGED_EVENT = "estudantedeti:cookie-consent-changed";

export function getStoredCookieConsent(): CookieConsentLevel | null {
  if (typeof window === "undefined") {
    return null;
  }

  const stored = window.localStorage.getItem(COOKIE_CONSENT_KEY);
  if (stored === "essential" || stored === "analytics") {
    return stored;
  }

  return null;
}

export function persistCookieConsent(level: CookieConsentLevel) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(COOKIE_CONSENT_KEY, level);

  if (level === "essential") {
    window.localStorage.removeItem(ANALYTICS_VISITOR_KEY);
  }

  window.dispatchEvent(new CustomEvent(COOKIE_CONSENT_CHANGED_EVENT, {
    detail: { level },
  }));
}

export function hasAnalyticsConsent() {
  return getStoredCookieConsent() === "analytics";
}

export function getAnalyticsVisitorStorageKey() {
  return ANALYTICS_VISITOR_KEY;
}
