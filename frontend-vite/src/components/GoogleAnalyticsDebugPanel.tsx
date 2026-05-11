import { useEffect, useMemo, useState } from "react";
import {
  GOOGLE_ANALYTICS_DEBUG_EVENT,
  getGoogleAnalyticsDebugState,
} from "../lib/googleAnalytics";

type DebugState = ReturnType<typeof getGoogleAnalyticsDebugState>;

function isDebugEnabled() {
  if (typeof window === "undefined") {
    return false;
  }

  const search = new URLSearchParams(window.location.search);
  const queryValue = search.get("ga_debug");

  if (queryValue === "1") {
    window.localStorage.setItem("ga_debug_enabled", "1");
    return true;
  }

  if (queryValue === "0") {
    window.localStorage.removeItem("ga_debug_enabled");
    return false;
  }

  return window.localStorage.getItem("ga_debug_enabled") === "1";
}

export function GoogleAnalyticsDebugPanel() {
  const [visible, setVisible] = useState(() => isDebugEnabled());
  const [state, setState] = useState<DebugState>(() => getGoogleAnalyticsDebugState());

  useEffect(() => {
    setVisible(isDebugEnabled());
    setState(getGoogleAnalyticsDebugState());

    function handleDebugEvent(event: Event) {
      const detail = (event as CustomEvent<DebugState>).detail;
      setState(detail);
    }

    window.addEventListener(GOOGLE_ANALYTICS_DEBUG_EVENT, handleDebugEvent);

    return () => {
      window.removeEventListener(GOOGLE_ANALYTICS_DEBUG_EVENT, handleDebugEvent);
    };
  }, []);

  const statusRows = useMemo(() => {
    const scriptStatus = !state.enabled
      ? "inativo"
      : state.scriptLoaded
        ? "carregado"
        : state.scriptInjected
          ? "injetado"
          : "nao carregado";

    return [
      ["Measurement ID", state.measurementId || "vazio"],
      ["GA habilitado", state.enabled ? "sim" : "nao"],
      ["Consentimento", state.hasConsent ? "analytics" : "sem analytics"],
      ["Script", scriptStatus],
      ["Ultimo page_view", state.lastPageViewPath || "nenhum"],
      ["Horario", state.lastPageViewAt ? new Date(state.lastPageViewAt).toLocaleString("pt-BR") : "-"],
    ] as const;
  }, [state]);

  if (!visible) {
    return null;
  }

  return (
    <aside className="ga-debug-panel" aria-label="Diagnostico do Google Analytics">
      <strong className="ga-debug-title">GA4 debug</strong>
      <div className="ga-debug-grid">
        {statusRows.map(([label, value]) => (
          <div className="ga-debug-row" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <p className="ga-debug-tip">Use <code>?ga_debug=0</code> para ocultar.</p>
    </aside>
  );
}
