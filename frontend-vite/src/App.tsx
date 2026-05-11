import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthPage } from "./components/AuthPage";
import { AboutPage } from "./components/AboutPage";
import { ContactPage } from "./components/ContactPage";
import { CustomPage } from "./components/CustomPage";
import { DashboardPage } from "./components/DashboardPage";
import { GoogleAnalyticsDebugPanel } from "./components/GoogleAnalyticsDebugPanel";
import { PrivacyPopup } from "./components/PrivacyPopup";
import { PublicArticlePage } from "./components/PublicArticlePage";
import { PublicHomePage } from "./components/PublicHomePage";
import { YoutubePage } from "./components/YoutubePage";
import { initializeGoogleAnalytics, syncGoogleAnalyticsConsent, trackGoogleAnalyticsPageView } from "./lib/googleAnalytics";
import { COOKIE_CONSENT_CHANGED_EVENT, getStoredCookieConsent } from "./lib/privacyConsent";
import { getStoredToken } from "./lib/session";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  if (!getStoredToken()) {
    return <Navigate to={`/app/login?redirect=${encodeURIComponent(location.pathname)}`} replace />;
  }
  return children;
}

function GuestRoute({ children }: { children: React.ReactNode }) {
  if (getStoredToken()) {
    return <Navigate to="/app/dashboard" replace />;
  }
  return children;
}

export default function App() {
  const location = useLocation();
  const isAdminArea = location.pathname.startsWith("/app");
  const [consentVersion, setConsentVersion] = useState(0);

  useEffect(() => {
    initializeGoogleAnalytics();
  }, []);

  useEffect(() => {
    function handleConsentChange() {
      syncGoogleAnalyticsConsent();
      setConsentVersion((current) => current + 1);
    }

    window.addEventListener(COOKIE_CONSENT_CHANGED_EVENT, handleConsentChange);

    return () => {
      window.removeEventListener(COOKIE_CONSENT_CHANGED_EVENT, handleConsentChange);
    };
  }, []);

  useEffect(() => {
    if (isAdminArea || getStoredCookieConsent() !== "analytics") {
      return;
    }

    trackGoogleAnalyticsPageView({
      page_title: document.title,
      page_location: window.location.href,
      page_path: `${location.pathname}${location.search}${location.hash}`,
    });
  }, [consentVersion, isAdminArea, location.hash, location.pathname, location.search]);

  return (
    <>
      <Routes>
        <Route path="/" element={<PublicHomePage />} />
        <Route path="/sobre" element={<AboutPage />} />
        <Route path="/youtube" element={<YoutubePage />} />
        <Route path="/contato" element={<ContactPage />} />
        <Route path="/paginas/:slug" element={<CustomPage />} />
        <Route path="/artigos/:id/:slug?" element={<PublicArticlePage />} />
        <Route path="/app/login" element={<GuestRoute><AuthPage mode="login" /></GuestRoute>} />
        <Route path="/app/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/login" element={<Navigate to="/app/login" replace />} />
        <Route path="/dashboard" element={<Navigate to="/app/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {!isAdminArea ? <GoogleAnalyticsDebugPanel /> : null}
      {!isAdminArea ? <PrivacyPopup /> : null}
    </>
  );
}
