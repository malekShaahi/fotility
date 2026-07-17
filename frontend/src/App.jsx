import { useState } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import AppShell from "@/components/layout/AppShell";
import LoadingScreen from "@/components/animations/LoadingScreen";
import PageTransition from "@/components/animations/PageTransition";
import Home from "@/pages/Home";
import LiveMatches from "@/pages/LiveMatches";
import Matches from "@/pages/Matches";
import Leagues from "@/pages/Leagues";
import LeagueDetails from "@/pages/LeagueDetails";
import Search from "@/pages/Search";
import Profile from "@/pages/Profile";
import MatchDetails from "@/pages/MatchDetails";
import useSocket from "./hooks/useSocket";

export default function App() {
  const [loading, setLoading] = useState(true);
  useSocket();
  const location = useLocation();

  if (loading) {
    return <LoadingScreen onDone={() => setLoading(false)} />;
  }

  return (
    <AppShell>
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route
            path="/"
            element={
              <PageTransition>
                <Home />
              </PageTransition>
            }
          />
          <Route
            path="/live"
            element={
              <PageTransition>
                <LiveMatches />
              </PageTransition>
            }
          />
          <Route
            path="/matches"
            element={
              <PageTransition>
                <Matches />
              </PageTransition>
            }
          />
          <Route
            path="/leagues"
            element={
              <PageTransition>
                <Leagues />
              </PageTransition>
            }
          />
          <Route
            path="/leagues/:id"
            element={
              <PageTransition>
                <LeagueDetails />
              </PageTransition>
            }
          />
          <Route
            path="/search"
            element={
              <PageTransition>
                <Search />
              </PageTransition>
            }
          />
          <Route
            path="/profile"
            element={
              <PageTransition>
                <Profile />
              </PageTransition>
            }
          />
          <Route
            path="/match/:id"
            element={
              <PageTransition>
                <MatchDetails />
              </PageTransition>
            }
          />
        </Routes>
      </AnimatePresence>
    </AppShell>
  );
}
