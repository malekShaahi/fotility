import { StrictMode } from "react";
import { MotionConfig, AnimatePresence } from "framer-motion";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import ErrorBoundary from "@/components/ErrorBoundary";
import SocketProvider from "@/context/SocketProvider";
import { ThemeProvider } from "@/context/ThemeContext";
import { CustomThemeProvider } from "@/context/CustomThemeContext";
import { AuthProvider } from "@/context/AuthContext";
import { LevelUpProvider, useLevelUp } from "@/context/LevelUpContext";
import LevelUpCelebration from "@/components/animations/LevelUpCelebration";

import App from "./App.jsx";
import "./styles/index.css";

/** Inner wrapper so the overlay can consume the context it's inside. */
function AppShell() {
  const { event, dismiss } = useLevelUp();
  return (
    <>
      <App />
      <AnimatePresence>
        {event && <LevelUpCelebration event={event} onDismiss={dismiss} />}
      </AnimatePresence>
    </>
  );
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
      <ThemeProvider>
      <CustomThemeProvider>
        <AuthProvider>
        <SocketProvider>
          <LevelUpProvider>
            <BrowserRouter>
              <AppShell />
            </BrowserRouter>
          </LevelUpProvider>
        </SocketProvider>
        </AuthProvider>
      </CustomThemeProvider>
      </ThemeProvider>
      </ErrorBoundary>
    </MotionConfig>
  </StrictMode>,
);
