import { useEffect, useState, useRef, useCallback } from "react";
import { api } from "@/services/api";
import { mapMatch, mapLeague } from "@/services/mappers";
import { toLocalISODate } from "@/utils/dateGroups";
import HeroBanner from "@/components/sections/HeroBanner";
import FeaturedLeagues from "@/components/sections/FeaturedLeagues";
import TodaysMatches from "@/components/sections/TodaysMatches";
import NewsSection from "@/components/sections/NewsSection";
import useHomeLiveSocket from "@/hooks/useHomeLiveSocket";

// const LIVE_POLL_MS = 15000;

export default function Home() {
  const [heroMatches, setHeroMatches] = useState([]);
  const [leagues, setLeagues] = useState([]);
  const [sectionLabel, setSectionLabel] = useState("");
  const [loading, setLoading] = useState(true);
  const [hasLive, setHasLive] = useState(false);
  // const timerRef = useRef(null);
  const aliveRef = useRef(true);

  /* ────────────────────────────────────────────
     Data fetchers
     ──────────────────────────────────────────── */

  /** Fetch and map live matches from the /matches/live endpoint. */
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
   * Fetch upcoming (not-started) matches for today, tomorrow, and the day
   * after tomorrow.  We deliberately start from offset 0 (today) so that
   * today's upcoming matches are never skipped.  Finished and live matches
   * are filtered out — only UPCOMING status passes through.
   */
  const fetchUpcoming = useCallback(async () => {
    const upcoming = [];
    const now = Date.now();

    for (let offset = 0; offset <= 2; offset++) {
      const d = new Date();
      d.setDate(d.getDate() + offset);
      const iso = toLocalISODate(d);
      if (!iso) continue;

      try {
        const res = offset === 0
          ? await api.getMatchesToday()
          : await api.getMatchesByDate(iso);
        const mapped = (res?.matchData || []).map(mapMatch).filter(Boolean);
        const notStarted = mapped.filter(
          (m) =>
            m.status === "UPCOMING" &&
            (!m.kickoff || new Date(m.kickoff).getTime() > now),
        );
        upcoming.push(...notStarted);
      } catch {
        /* skip unavailable dates */
      }

      // Once we've checked today (offset 0), stop early if we already have matches
      if (offset >= 1 && upcoming.length > 0) break;
    }

    return upcoming.sort(
      (a, b) => new Date(a.kickoff || 0) - new Date(b.kickoff || 0),
    );
  }, []);

  /**
   * Live socket handler.
   *
   * The socket pushes live matches every ~20s via cron. If it reports an
   * empty array (no live games right now), we must NOT blank the hero —
   * we only fall back to an HTTP fetch of upcoming matches if we were
   * actually showing live matches a moment ago (i.e. a live → not-live
   * transition). If we were already showing "Upcoming", we leave it as-is.
   */
  const handleLiveSocketUpdate = useCallback(
    (matches) => {
      const mapped = (matches || []).map(mapMatch).filter(Boolean);

      if (mapped.length > 0) {
        setHeroMatches(mapped);
        setHasLive(true);
        setSectionLabel("Live");
        return;
      }

      setHasLive((wasLive) => {
        if (wasLive) {
          fetchUpcoming().then((upcoming) => {
            if (!aliveRef.current) return;
            if (upcoming.length > 0) {
              setHeroMatches(upcoming);
              setSectionLabel("Upcoming");
            } else {
              setHeroMatches([]);
              setSectionLabel("");
            }
          });
        }
        return false;
      });
    },
    [fetchUpcoming],
  );

  useHomeLiveSocket(handleLiveSocketUpdate);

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
        setSectionLabel("Live");
        setHasLive(true);
        return;
      }

      // ── Step 2: no live → fetch upcoming ──
      setHasLive(false);
      const upcoming = await fetchUpcoming();
      if (!aliveRef.current) return;

      if (upcoming.length > 0) {
        setHeroMatches(upcoming);
        setSectionLabel("Upcoming");
      } else {
        // No live, no upcoming — empty state
        setHeroMatches([]);
        setSectionLabel("");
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

    async function init() {
      // Resolve hero FIRST (live check → upcoming fallback).
      // Loading stays true until this completes, so the skeleton is shown.
      await resolveHero(true);

      // Fetch leagues in parallel with hero (non-blocking for hero display,
      // but we keep loading=true until both are done to avoid layout shift).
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
  }, [resolveHero]);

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
  //           setSectionLabel("Upcoming");
  //         } else {
  //           setHeroMatches([]);
  //           setSectionLabel("");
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
      <HeroBanner matches={heroMatches} loading={loading} />
      <FeaturedLeagues leagues={leagues} />
      <TodaysMatches title={sectionLabel} matches={heroMatches} />
      <NewsSection news={[]} />
    </div>
  );
}
