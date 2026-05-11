import { hasAnalyticsConsent } from "./privacyConsent";

const GOOGLE_ANALYTICS_SCRIPT_ID = "google-analytics-gtag";
export const GOOGLE_ANALYTICS_DEBUG_EVENT = "estudantedeti:ga-debug";

type GoogleAnalyticsDebugState = {
  measurementId: string;
  enabled: boolean;
  hasConsent: boolean;
  scriptInjected: boolean;
  scriptLoaded: boolean;
  lastPageViewPath: string | null;
  lastPageViewAt: string | null;
};

const debugState: GoogleAnalyticsDebugState = {
  measurementId: "",
  enabled: false,
  hasConsent: false,
  scriptInjected: false,
  scriptLoaded: false,
  lastPageViewPath: null,
  lastPageViewAt: null,
};

function getMeasurementId() {
  return (import.meta.env.VITE_GA_MEASUREMENT_ID ?? "").trim();
}

function ensureDataLayer() {
  window.dataLayer = window.dataLayer ?? [];
}

function gtag(...args: unknown[]) {
  ensureDataLayer();
  window.dataLayer?.push(args);
}

function hasScriptLoaded() {
  return Boolean(document.getElementById(GOOGLE_ANALYTICS_SCRIPT_ID));
}

function emitDebugState() {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(
    new CustomEvent(GOOGLE_ANALYTICS_DEBUG_EVENT, {
      detail: getGoogleAnalyticsDebugState(),
    }),
  );
}

function syncDebugState(next: Partial<GoogleAnalyticsDebugState> = {}) {
  Object.assign(debugState, next, {
    measurementId: getMeasurementId(),
    enabled: isGoogleAnalyticsEnabled(),
    hasConsent: hasAnalyticsConsent(),
    scriptInjected: hasScriptLoaded(),
  });
  emitDebugState();
}

export function isGoogleAnalyticsEnabled() {
  return getMeasurementId() !== "";
}

export function getGoogleAnalyticsDebugState() {
  return { ...debugState };
}

export function syncGoogleAnalyticsConsent() {
  if (typeof window === "undefined" || !isGoogleAnalyticsEnabled()) {
    syncDebugState();
    return;
  }

  gtag("consent", "update", {
    analytics_storage: hasAnalyticsConsent() ? "granted" : "denied",
  });
  syncDebugState();
}

export function initializeGoogleAnalytics() {
  if (typeof window === "undefined" || !isGoogleAnalyticsEnabled()) {
    syncDebugState();
    return;
  }

  const measurementId = getMeasurementId();

  ensureDataLayer();

  if (!window.gtag) {
    window.gtag = gtag;
  }

  if (!hasScriptLoaded()) {
    const script = document.createElement("script");
    script.id = GOOGLE_ANALYTICS_SCRIPT_ID;
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    script.onload = () => {
      syncDebugState({ scriptLoaded: true, scriptInjected: true });
    };
    document.head.appendChild(script);

    window.gtag("js", new Date());
    window.gtag("consent", "default", {
      analytics_storage: "denied",
    });
    window.gtag("config", measurementId, {
      send_page_view: false,
    });
  }

  syncDebugState();
  syncGoogleAnalyticsConsent();
}

type GoogleAnalyticsPageViewInput = {
  page_title?: string;
  page_location: string;
  page_path: string;
};

export function trackGoogleAnalyticsPageView(input: GoogleAnalyticsPageViewInput) {
  if (
    typeof window === "undefined"
    || !isGoogleAnalyticsEnabled()
    || !hasAnalyticsConsent()
    || typeof window.gtag !== "function"
  ) {
    syncDebugState();
    return;
  }

  window.gtag("event", "page_view", input);
  syncDebugState({
    lastPageViewPath: input.page_path,
    lastPageViewAt: new Date().toISOString(),
  });
}
