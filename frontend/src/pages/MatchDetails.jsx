import { useEffect, useState, useCallback, useRef, memo } from "react";
import { useParams, Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { FiChevronLeft, FiClock } from "react-icons/fi";
import { api } from "@/services/api";
import useMatchSocket from "@/hooks/useMatchSocket";
import { mapMatchDetail } from "@/services/matchDetailMapper";
import Scoreboard from "@/components/match/Scoreboard";
import MatchTabs from "@/components/match/MatchTabs";
import StatBar from "@/components/match/StatBar";
import MomentumChart from "@/components/match/MomentumChart";
import Timeline from "@/components/match/Timeline";
import Lineups from "@/components/match/Lineups";
import PredictionWidget from "@/components/match/PredictionWidget";
import HeadToHead from "@/components/match/HeadToHead";
import FactsSection from "@/components/match/FactsSection";
import FactGroup from "@/components/match/FactGroup";
import LiveMatchCard from "@/components/match/LiveMatchCard";
import GlassCard from "@/components/ui/GlassCard";

// const POLL_INTERVAL = 15000;

export default function MatchDetails() {
  const { id } = useParams();
  const matchId = Number(id);
  const [tab, setTab] = useState("Overview");
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  // const timerRef = useRef(null);

  const fetchDetail = useCallback((mid) => {
    api
      .getMatchDetail(mid)
      .then((res) => {
        const mapped = mapMatchDetail(res);
        if (!mapped) setError(true);
        else setDetail(mapped);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  // Initial load + id change
  useEffect(() => {
    setTab("Overview");
    setDetail(null);
    setError(false);
    setLoading(true);
    fetchDetail(matchId);
  }, [matchId, fetchDetail]);

  useMatchSocket(matchId, (data) => {
    const mapped = mapMatchDetail(data);

    // console.log("MAPPED DATA:", mapped);

    if (mapped) {
      setDetail(mapped);
      setLoading(false);
    }
  });

  // Auto-refresh polling while match is live
  // useEffect(() => {
  //   if (loading || error) return;
  //   const isLive =
  //     detail?.header?.status?.started &&
  //     !detail?.header?.status?.finished &&
  //     !detail?.header?.status?.cancelled;
  //   if (!isLive) return;

  //   const tick = () => {
  //     api
  //       .getMatchDetail(matchId)
  //       .then((res) => {
  //         const mapped = mapMatchDetail(res);
  //         if (mapped) {
  //           setDetail(mapped);
  //           if (mapped.header?.status?.finished) {
  //             clearInterval(timerRef.current);
  //           }
  //         }
  //       })
  //       .catch(() => {
  //         /* silent */
  //       });
  //   };

  //   timerRef.current = setInterval(tick, POLL_INTERVAL);
  //   return () => clearInterval(timerRef.current);
  // }, [
  //   matchId,
  //   loading,
  //   error,
  //   detail?.header?.status?.started,
  //   detail?.header?.status?.finished,
  //   detail?.header?.status?.cancelled,
  // ]);

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-4 w-16 rounded bg-[var(--color-surface-2)]" />
        <div className="h-52 rounded-[28px] bg-[var(--color-surface-2)]" />
        <div className="h-10 rounded-2xl bg-[var(--color-surface-2)]" />
        <div className="h-48 rounded-3xl bg-[var(--color-surface-2)]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-20 text-center">
        <FiChevronLeft className="w-5 h-5 mx-auto mb-4 text-[var(--color-muted)]" />
        <p className="text-sm text-[var(--color-muted)]">
          Could not load this match's details.
        </p>
        <Link
          to="/"
          className="text-sm text-[var(--color-emerald)] hover:underline mt-2 inline-block"
        >
          Go home
        </Link>
      </div>
    );
  }

  if (!detail) return null;

  const header = detail?.header ?? { home: {}, away: {}, status: {} };
  const general = detail?.general ?? {};
  const stats = detail?.stats ?? [];
  const events = detail?.events ?? [];
  const lineups = detail?.lineups ?? null;
  const playerRatings = detail?.playerRatings ?? null;
  const momentum = detail?.momentum ?? null;
  const prediction = detail?.prediction ?? null;
  const h2h = detail?.h2h ?? null;
  const facts = detail?.facts ?? null;
  const isLive = !!detail?.isLive;

  const homeShort = header?.home?.short ?? header?.home?.name ?? "Home";
  const awayShort = header?.away?.short ?? header?.away?.name ?? "Away";

  return (
    <div className="match-details-page">
      <Link
        to="/"
        className="match-details-back inline-flex items-center gap-1 text-sm text-[var(--color-muted)] hover:text-[var(--color-white)] mb-4 transition-colors"
      >
        <FiChevronLeft className="w-4 h-4" /> Back
      </Link>

      <Scoreboard detail={detail} />
      <MatchTabs active={tab} onChange={setTab} />

      <AnimatePresence mode="wait">
        <motion.div
          className="match-details-content"
          key={`${id}-${tab}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
        >
          {tab === "Overview" && (
            <div className="match-details-sections space-y-4">
              {facts?.matchInfo && (
                <GlassCard tilt={false} className="p-5">
                  <FactGroup
                    name={facts.matchInfo.name}
                    items={facts.matchInfo.items}
                  />
                </GlassCard>
              )}

              {momentum && momentum.length > 0 && (
                <GlassCard tilt={false} className="p-5">
                  <h3 className="text-sm font-semibold mb-4">Momentum</h3>
                  <MomentumChart
                    data={momentum}
                    homeShort={homeShort}
                    awayShort={awayShort}
                  />
                </GlassCard>
              )}

              {prediction && (
                <GlassCard tilt={false} className="p-5">
                  <h3 className="text-sm font-semibold mb-4">
                    Match Prediction
                  </h3>
                  <PredictionWidget
                    prediction={prediction}
                    homeShort={homeShort}
                    awayShort={awayShort}
                  />
                </GlassCard>
              )}

              <GlassCard tilt={false} className="p-5">
                <h3 className="text-sm font-semibold mb-4">Key Stats</h3>
                {stats.length > 0 ? (
                  stats
                    .slice(0, 5)
                    .map((s, i) => <StatBar key={s?.key ?? i} stat={s} />)
                ) : (
                  <EmptyState message="No stats available for this match." />
                )}
              </GlassCard>
            </div>
          )}

          {tab === "Stats" && (
            <div className="match-details-sections space-y-4">
              {/* Live Match card — appears first when the match is live */}
              <LiveMatchCard
                facts={facts?.liveMatch}
                eventFeed={facts?.eventFeed}
                statusShort={header?.status?.short}
                isLive={isLive}
              />

              <GlassCard tilt={false} className="p-5">
                {stats.length ? (
                  stats.map((s, i) => <StatBar key={s?.key ?? i} stat={s} />)
                ) : (
                  <EmptyState message="No stats available for this match." />
                )}
              </GlassCard>
            </div>
          )}

          {tab === "Lineups" && (
            <GlassCard tilt={false} className="p-5">
              {lineups ? (
                <Lineups
                  lineups={lineups}
                  ratings={playerRatings}
                  homeName={header?.home?.name ?? "Home"}
                  awayName={header?.away?.name ?? "Away"}
                />
              ) : (
                <EmptyState message="Lineups aren't available yet." />
              )}
            </GlassCard>
          )}

          {tab === "Timeline" && (
            <GlassCard tilt={false} className="p-5">
              {events.length ? (
                <Timeline
                  events={events}
                  homeName={header?.home?.name ?? "Home"}
                />
              ) : (
                <EmptyState message="No events yet." />
              )}
            </GlassCard>
          )}

          {tab === "Facts" && <FactsSection facts={facts} />}

          {tab === "H2H" && (
            <HeadToHead
              data={h2h}
              homeTeam={{ id: header?.home?.id, name: header?.home?.name }}
              awayTeam={{ id: header?.away?.id, name: header?.away?.name }}
            />
          )}
        </motion.div>
      </AnimatePresence>

      <div className="match-details-footer mt-5 text-center text-[11px] font-mono text-[var(--color-muted-dim)]">
        {general?.round ?? ""}
        {general?.round && general?.matchId != null ? " · " : ""}Match #
        {general?.matchId ?? "—"}
      </div>
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-[var(--color-muted)]">
      <div
        className="w-10 h-10 rounded-full flex items-center justify-center mb-3"
        style={{ background: "rgba(255,255,255,0.04)" }}
      >
        <FiClock className="w-5 h-5" />
      </div>
      <p className="text-sm">{message}</p>
    </div>
  );
}
