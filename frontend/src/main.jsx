import { StrictMode } from "react";
import { MotionConfig } from "framer-motion";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import ErrorBoundary from "@/components/ErrorBoundary";
import SocketProvider from "@/context/SocketProvider";
import { ThemeProvider } from "@/context/ThemeContext";

import App from "./App.jsx";
import "./styles/index.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
      <ThemeProvider>
        <SocketProvider>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </SocketProvider>
      </ThemeProvider>
      </ErrorBoundary>
    </MotionConfig>
  </StrictMode>,
);
