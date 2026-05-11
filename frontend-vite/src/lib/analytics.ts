import { API_URL } from "./api";
import { hasAnalyticsConsent, getAnalyticsVisitorStorageKey } from "./privacyConsent";

function getVisitorId() {
  if (typeof window === "undefined") {
    return "server";
  }

  const storageKey = getAnalyticsVisitorStorageKey();
  const existing = window.localStorage.getItem(storageKey);
  if (existing) {
    return existing;
  }

  const next = typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `visitor-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  window.localStorage.setItem(storageKey, next);
  return next;
}

type TrackPageViewInput = {
  pageType: "home" | "site_page" | "article";
  pageKey: string;
  pageTitle?: string;
  path: string;
};

export async function trackPageView({ pageType, pageKey, pageTitle, path }: TrackPageViewInput) {
  if (typeof window === "undefined" || !hasAnalyticsConsent()) {
    return;
  }

  try {
    await fetch(`${API_URL}/analytics/page-view`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        visitor_id: getVisitorId(),
        page_type: pageType,
        page_key: pageKey,
        page_title: pageTitle ?? "",
        path,
        referrer: document.referrer || "",
      }),
      keepalive: true,
    });
  } catch {
    // Falhas de rastreamento nao devem quebrar a experiencia publica.
  }
}
