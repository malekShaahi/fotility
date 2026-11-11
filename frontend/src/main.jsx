import { StrictMode, lazy, Suspense } from "react";
import { LazyMotion } from "framer-motion";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import ErrorBoundary from "@/components/ErrorBoundary";
import SocketProvider from "@/context/SocketProvider";
import { ThemeProvider } from "@/context/ThemeContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { CustomThemeProvider } from "@/context/CustomThemeContext";
import { AuthProvider } from "@/context/AuthContext";
import { LevelUpProvider, useLevelUp } from "@/context/LevelUpContext";
import { ToastProvider } from "@/context/ToastContext";

import App from "./App.jsx";
import { langFromPathname, withLangPrefix } from "@/utils/seo";
import "./styles/index.css";

const loadMotionFeatures = () =>
  import("@/utils/motionFeatures").then((mod) => mod.default);

// framer-motion is ~⅓ of the old initial bundle; the celebration only needs
// it the rare moment a level-up happens, so it is loaded on demand.
const LevelUpCelebration = lazy(() =>
  import("@/components/animations/LevelUpCelebration"),
);

/** Inner wrapper so the overlay can consume the context it's inside. */
function AppShell() {
  const { event, dismiss } = useLevelUp();
  return (
    <>
      <App />
      {event && (
        <Suspense fallback={null}>
          <LevelUpCelebration event={event} onDismiss={dismiss} />
        </Suspense>
      )}
    </>
  );
}

// One URL per language: Persian at /…, English at /en/…
// Returning visitors who explicitly chose English (and first-time visitors on
// a non-Persian device) are sent to the English URL. Crawlers never are, so
// the Persian pages stay indexable at their own addresses.
(function redirectToPreferredLanguage() {
  const { pathname, search, hash } = window.location;
  if (langFromPathname(pathname) === "en") return;
  if (/bot|crawl|spider|slurp|googlebot|bingbot|yandex|baidu|duckduck|lighthouse/i.test(navigator.userAgent)) return;
  let stored = null;
  try { stored = window.localStorage.getItem("fotility-language"); } catch { /* ignore */ }
  const deviceIsPersian = String((navigator.languages && navigator.languages[0]) || navigator.language || "")
    .toLowerCase().startsWith("fa");
  const wantsEnglish = stored ? stored === "en" : !deviceIsPersian;
  if (wantsEnglish) window.location.replace(withLangPrefix(pathname, "en") + search + hash);
})();

// Start downloading the home route's chunk right away instead of after the
// router has rendered and Suspense has asked for it (removes a request waterfall).
// Same specifiers as App.jsx, so the bundler shares the chunk.
(function prefetchHomeRoute() {
  const path = window.location.pathname.replace(/^\/en(?=\/|$)/, "") || "/";
  if (path !== "/") return;
  if (window.matchMedia("(min-width: 1024px)").matches) import("@/pages/Home");
  else import("@/mobile/pages/MHome");
})();

const routerBasename = langFromPathname(window.location.pathname) === "en" ? "/en" : "/";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ErrorBoundary>
      <LanguageProvider>
        <ThemeProvider>
          <CustomThemeProvider>
            <AuthProvider>
              <SocketProvider>
                <LevelUpProvider>
                  <ToastProvider>
                    <LazyMotion features={loadMotionFeatures}>
                      <BrowserRouter basename={routerBasename}>
                        <AppShell />
                      </BrowserRouter>
                    </LazyMotion>
                  </ToastProvider>
                </LevelUpProvider>
              </SocketProvider>
            </AuthProvider>
          </CustomThemeProvider>
        </ThemeProvider>
      </LanguageProvider>
    </ErrorBoundary>
  </StrictMode>,
);

// Anonymous visitor count: runs once the browser is idle so it never competes
// with first paint. Sends at most one event per visitor per 24 hours.
const reportVisit = () => import("@/services/analytics").then((m) => m.trackVisitor());
if (typeof window.requestIdleCallback === "function") {
  window.requestIdleCallback(reportVisit, { timeout: 4000 });
} else {
  setTimeout(reportVisit, 1500);
}

// Registered after load so it never competes with boot; dev stays uncached.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}
