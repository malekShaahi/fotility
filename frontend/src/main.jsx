import { StrictMode, lazy, Suspense } from "react";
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
import "./styles/index.css";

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
                    <BrowserRouter>
                      <AppShell />
                    </BrowserRouter>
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

// Registered after load so it never competes with boot; dev stays uncached.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}
