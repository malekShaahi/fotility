import { useEffect, useState, useRef, useCallback } from "react";
import { api } from "@/services/api";
import { mapMatch, mapLeague } from "@/services/mappers";
import { toLocalISODate } from "@/utils/dateGroups";
import HeroBanner from "@/components/sections/HeroBanner";
import FeaturedLeagues from "@/components/sections/FeaturedLeagues";
import TodaysMatches from "@/components/sections/TodaysMatches";
import HomePrompt from "@/components/sections/HomePrompt";
import ErrorState from "@/components/ui/ErrorState";
import useLiveMatchesSocket from "@/hooks/useLiveMatchesSocket";
import { useLanguage } from "@/context/LanguageContext";

// const LIVE_POLL_MS = 15000;

export default function Home() {
  const { t } = useLanguage();
  const [heroMatches, setHeroMatches] = useState([]);
  const [homeMatches, setHomeMatches] = useState([]);
  const [leagues, setLeagues] = useState([]);
  const [homeSectionLabelKey, setHomeSectionLabelKey] = useState("common.todaysMatches");
  const [loading, setLoading] = useState(true);
  const [hasLive, setHasLive] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  // const timerRef = useRef(null);
  const aliveRef = useRef(true);

  /* ────────────────────────────────────────────
     Data fetchers
     ──────────────────────────────────────────── */

  /**
   * Fetch and map live matches from the /matches/live endpoint.
   *
   * Live matches ALWAYS take priority in the hero — regardless of which
   * calendar day their kickoff belongs to. A game that started last night
   * and is still in progress this morning is still "live" and must be shown
   * first; filtering it to "today" would silently drop it and the hero would
   * fall back to today's fixtures, which is exactly the behaviour the user
   * reported as a bug.
   */
  const fetchLive = useCallback(async () => {
    try {
      const res = await api.getLiveMatches().catch(() => ({ liveMatches: [] }));
      if (!aliveRef.current) return [];
      return (res?.liveMatches || []).map(mapMatch).filter(Boolean);
    } catch {
      return [];
    }
  }, []);

  /**
   * Homepage match selection:
   * 1) If today has any matches, show TODAY — never mix tomorrow into it.
   * 2) If today is empty, walk forward until the first day with matches.
   */
  const fetchHomeMatches = useCallback(async () => {
    const getDay = async (offset) => {
      const d = new Date();
      d.setDate(d.getDate() + offset);
      const iso = toLocalISODate(d);
      try {
        // Always use the explicit date endpoint. The /matches/today endpoint
      // can be affected by the backend/server timezone and may return the
      // next UTC day while the browser is still on the current local day.
      const res = await api.getMatchesByDate(iso);
        return (res?.matchData || []).map(mapMatch).filter(Boolean);
      } catch {
        // null (not []) = "the request failed", so the page can tell
        // "nothing scheduled" apart from "we couldn't load it".
        return null;
      }
    };

    const today = await getDay(0);
    if (today === null) {
      return { matches: [], labelKey: "common.todaysMatches", failed: true };
    }
    if (today.length > 0) {
      return { matches: today, labelKey: "common.todaysMatches" };
    }

    for (let offset = 1; offset <= 7; offset += 1) {
      const matches = await getDay(offset);
      if (matches && matches.length > 0) {
        return { matches, labelKey: "common.upcomingMatches" };
      }
    }

    return { matches: [], labelKey: "common.todaysMatches" };
  }, []);

  /**
   * Upcoming matches are used only by the hero fallback when there is no live
   * game. They intentionally exclude finished matches.
   */
  const fetchUpcoming = useCallback(async () => {
    // Resolve the hero by an explicit LOCAL calendar date. Never use
    // /matches/today here because its server timezone can make "today" mean
    // tomorrow for the browser.
    const today = await (async () => {
      const d = new Date();
      const iso = toLocalISODate(d);
      try {
        const res = await api.getMatchesByDate(iso);
        return (res?.matchData || []).map(mapMatch).filter(Boolean);
      } catch {
        return [];
      }
    })();

    // If today's exact date has any fixtures, the hero is locked to today.
    // Do not filter these by kickoff/status: a finished or live match is
    // still a match belonging to today.
    if (today.length > 0) {
      return today.sort((a, b) => new Date(a.kickoff || 0) - new Date(b.kickoff || 0));
    }

    // Only when today's exact date is empty do we search forward.
    const todayDate = new Date();
    for (let offset = 1; offset <= 7; offset += 1) {
      const d = new Date(todayDate);
      d.setDate(d.getDate() + offset);
      const iso = toLocalISODate(d);
      try {
        const res = await api.getMatchesByDate(iso);
        const matches = (res?.matchData || []).map(mapMatch).filter(Boolean);
        if (matches.length > 0) {
          return matches.sort((a, b) => new Date(a.kickoff || 0) - new Date(b.kickoff || 0));
        }
      } catch {
        // Try the next date.
      }
    }

    return [];
  }, []);

  /**
   * Live socket handler.
   *
   * The socket pushes the full list of currently-live matches every ~20s via
   * cron. We use the same payload to keep TWO views in sync:
   *
   *   1. The hero (large header) — live matches always win, and we fall back
   *      to upcoming fixtures only on a live → not-live transition.
   *   2. The "Today's matches" section below the hero — each match that is
   *      currently live gets its score/minute/status refreshed in place, and
   *      any live match that is not yet in the section (e.g. a fixture from
   *      another day that is still in progress) is prepended so the user can
   *      see it without scrolling to a different day tab.
   *
   * If the socket reports an empty array (no live games right now), we must
   * NOT blank the hero — we only fall back to an HTTP fetch of upcoming
   * matches if we were actually showing live matches a moment ago (i.e. a
   * live → not-live transition). If we were already showing "Upcoming", we
   * leave it as-is.
   */
  const handleLiveSocketUpdate = useCallback(
    (matches) => {
      const mapped = (matches || []).map(mapMatch).filter(Boolean);

      // ── Refresh the section below the hero (TodaysMatches) ──
      // Merge by id so existing cards update in place; prepend any live
      // match that isn't already in the list so it surfaces at the top.
      if (mapped.length > 0) {
        const liveById = new Map(mapped.map((m) => [m.id, m]));
        setHomeMatches((prev) => {
          const updated = prev.map((m) => liveById.get(m.id) ?? m);
          const existingIds = new Set(prev.map((m) => m.id));
          const fresh = mapped.filter((m) => !existingIds.has(m.id));
          return fresh.length > 0 ? [...fresh, ...updated] : updated;
        });
      }

      // ── Refresh the hero (large header) ──
      if (mapped.length > 0) {
        setHeroMatches(mapped);
        setHasLive(true);
        return;
      }

      setHasLive((wasLive) => {
        if (wasLive) {
          fetchUpcoming().then((upcoming) => {
            if (!aliveRef.current) return;
            if (upcoming.length > 0) {
              setHeroMatches(upcoming);
            } else {
              setHeroMatches([]);
            }
          });
        }
        return false;
      });
    },
    [fetchUpcoming],
  );

  useLiveMatchesSocket(handleLiveSocketUpdate);

  /**
   * Core hero-resolution logic.
   *
   *  Priority 1 – LIVE matches (carousel if >1, single if exactly 1).
   *  Priority 2 – Upcoming matches (today → tomorrow → day after tomorrow).
   *  Finished matches are NEVER shown in the hero.
   */
  const resolveHero = useCallback(
    async (isInitial = false) => {
      // ── Step 1: always check live first ──
      const liveMatches = await fetchLive();
      if (!aliveRef.current) return;

      if (liveMatches.length > 0) {
        setHeroMatches(liveMatches);
        
        setHasLive(true);
        return;
      }

      // ── Step 2: no live → today's fixtures first ──
      setHasLive(false);
      const todayOrFuture = await fetchUpcoming();
      if (!aliveRef.current) return;

      if (todayOrFuture.length > 0) {
        setHeroMatches(todayOrFuture);
        
      } else {
        // No live, no upcoming — empty state
        setHeroMatches([]);
        
      }
    },
    [fetchLive, fetchUpcoming],
  );

  /* ────────────────────────────────────────────
     Initial load
     ──────────────────────────────────────────── */
  useEffect(() => {
    aliveRef.current = true;
    setLoading(true);
    setLoadError(false);

    async function init() {
      // Resolve hero FIRST (live check → upcoming fallback).
      // Loading stays true until this completes, so the skeleton is shown.
      const [homeResult] = await Promise.all([
        fetchHomeMatches(),
        resolveHero(true),
      ]);

      if (aliveRef.current) {
        // Merge instead of overwrite: if the live socket has already pushed
        // matches into `homeMatches` while we were fetching, keep them and
        // only append the new ones from this HTTP fetch (deduped by id).
        setHomeMatches((prev) => {
          if (prev.length === 0) return homeResult.matches;
          const existingIds = new Set(prev.map((m) => m.id));
          const newFromInit = homeResult.matches.filter((m) => !existingIds.has(m.id));
          return newFromInit.length > 0 ? [...prev, ...newFromInit] : prev;
        });
        setHomeSectionLabelKey(homeResult.labelKey);
        if (homeResult.failed) setLoadError(true);
      }

      try {
        const lg = await api.getLeagues().catch(() => ({ leagueData: [] }));
        if (aliveRef.current) {
          setLeagues((lg?.leagueData || []).map(mapLeague).filter(Boolean));
        }
      } catch {
        /* skip */
      }

      if (aliveRef.current) setLoading(false);
    }

    init();
    return () => {
      aliveRef.current = false;
    };
  }, [resolveHero, fetchHomeMatches, reloadKey]);

  /* ────────────────────────────────────────────
     Live polling – same interval as MatchDetails
     ──────────────────────────────────────────── */
  // useEffect(() => {
  //   if (!hasLive || loading) return;

  //   const tick = async () => {
  //     const liveMatches = await fetchLive();
  //     if (!aliveRef.current) return;

  //     if (liveMatches.length > 0) {
  //       // Still live — update scores / minutes / status in-place
  //       setHeroMatches(liveMatches);
  //     } else {
  //       // Match finished during poll — seamlessly switch to upcoming
  //       setHasLive(false);
  //       const upcoming = await fetchUpcoming();
  //       if (aliveRef.current) {
  //         if (upcoming.length > 0) {
  //           setHeroMatches(upcoming);
  //           
  //         } else {
  //           setHeroMatches([]);
  //           
  //         }
  //       }
  //     }
  //   };

  //   timerRef.current = setInterval(tick, LIVE_POLL_MS);
  //   return () => clearInterval(timerRef.current);
  // }, [hasLive, loading, fetchLive, fetchUpcoming]);

  /* ────────────────────────────────────────────
     Render
     ──────────────────────────────────────────── */
  return (
    <div>
      {/* Crawlable heading + intro for search engines (fa/en). */}
      <h1 className="sr-only">{t("seo.homeH1")}</h1>
      <p className="sr-only">{t("seo.homeIntro")}</p>
      <HeroBanner matches={heroMatches} loading={loading} />

      {/* Today's matches come first — they are what most people open the app for. */}
      {loadError && !loading ? (
        <ErrorState
          className="mb-8"
          title={t("home.loadFailedTitle")}
          message={t("errors.network")}
          onRetry={() => setReloadKey((n) => n + 1)}
        />
      ) : (
        <TodaysMatches title={t(homeSectionLabelKey)} matches={homeMatches} />
      )}

      <FeaturedLeagues leagues={leagues} />
      <HomePrompt />
    </div>
  );
}
