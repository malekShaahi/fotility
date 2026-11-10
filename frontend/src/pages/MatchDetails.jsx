import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, Clock, ChevronRight, Loader2 } from "lucide-react";
import { api } from "@/services/api";
import useMatchSocket from "@/hooks/useMatchSocket";
import { mapMatchDetail } from "@/services/matchDetailMapper";
import { useLanguage } from "@/context/LanguageContext";
import { getLocalizedName } from "@/utils/getLocalizedName";
import useDocumentMeta from "@/hooks/useDocumentMeta";
import Scoreboard from "@/components/match/Scoreboard";
import MatchTabs from "@/components/match/MatchTabs";
import StatBar from "@/components/match/StatBar";
import MomentumChart from "@/components/match/MomentumChart";
import Timeline from "@/components/match/Timeline";
import Lineups from "@/components/match/Lineups";
import PredictionWidget from "@/components/match/PredictionWidget";
import UserPrediction from "@/components/match/UserPrediction";
import HeadToHead from "@/components/match/HeadToHead";
import FactsSection from "@/components/match/FactsSection";
import FactGroup from "@/components/match/FactGroup";
import LiveMatchCard from "@/components/match/LiveMatchCard";
import ErrorState from "@/components/ui/ErrorState";
import Section from "@/components/ui/Section";
import BackButton from "@/components/ui/BackButton";
import InfoTip from "@/components/ui/InfoTip";
import { useAuth } from "@/context/AuthContext";
import useGamification from "@/hooks/useGamification";

/**
 * Score how complete a lineups payload is, so socket updates that carry a
 * degraded/partial lineup (a few players, missing ids/names) never replace
 * the fuller lineup already rendered.  Complete = 11 starters + subs per team.
 */
function lineupsCompleteness(lineups) {
  if (!lineups?.home?.startXI && !lineups?.away?.startXI) return 0;
  const scoreSide = (side = {}) => {
    const starters = Array.isArray(side.startXI) ? side.startXI : [];
    const subs = Array.isArray(side.subs) ? side.subs : [];
    const total = starters.length + subs.length;
    const known = [...starters, ...subs].filter((p) => p?.id != null || p?.name).length;
    return total * 100 + known;
  };
  return scoreSide(lineups.home) + scoreSide(lineups.away);
}

/**
 * Deep-merge a WebSocket update into the current match detail state.
 *
 * Socket payloads are often partial (e.g. only score + status + events),
 * missing lineups, playerRatings, H2H, etc.  Replacing the whole state would
 * wipe those fields and break the formation display.
 *
 * Strategy:
 *  - Always take the new: status, score, events, stats, isLive, facts
 *  - Preserve current if the new lacks data: lineups, playerRatings, h2h, general
 *  - For team names: keep current if new falls back to "Home"/"Away"
 */
export function mergeMatchDetail(current, incoming) {
  if (!current) return incoming;
  if (!incoming) return current;

  // If the incoming payload has no score AND no status change, it's
  // probably a degraded partial packet — keep current entirely.
  const incomingScore = incoming?.header?.home?.score ?? incoming?.header?.away?.score;
  const currentScore = current?.header?.home?.score ?? current?.header?.away?.score;
  const incomingStatus = incoming?.header?.status?.short;
  const currentStatus = current?.header?.status?.short;
  if (incomingScore == null && incomingStatus === currentStatus) return current;

  const merged = { ...incoming };

  // Preserve lineups if the incoming payload lacks them (common for socket updates)
  if (!incoming.lineups && current.lineups) {
    merged.lineups = current.lineups;
  } else if (
    incoming.lineups && current.lineups &&
    lineupsCompleteness(incoming.lineups) < lineupsCompleteness(current.lineups)
  ) {
    // Socket updates occasionally carry a degraded/partial lineup.  Prefer the
    // richer, stable lineup so the formation display never flickers or empties.
    merged.lineups = current.lineups;
  }

  // Preserve player ratings if incoming lacks them
  if ((!incoming.playerRatings?.byId || Object.keys(incoming.playerRatings?.byId).length === 0)
      && current.playerRatings?.byId && Object.keys(current.playerRatings?.byId).length > 0) {
    merged.playerRatings = current.playerRatings;
  }

  // Preserve H2H if incoming lacks it
  if (!incoming.h2h && current.h2h) {
    merged.h2h = current.h2h;
  }

  // Preserve general info if incoming lacks it
  if (!incoming.general?.matchId && current.general?.matchId) {
    merged.general = current.general;
  }

  // Protect team names: if incoming fell back to "Home"/"Away" but current
  // has real names, keep the current names
  if (incoming.header?.home?.name === "Home" && current.header?.home?.name && current.header?.home?.name !== "Home") {
    merged.header = { ...merged.header, home: { ...merged.header.home, name: current.header.home.name, short: current.header.home.short || current.header.home.name } };
  }
  if (incoming.header?.away?.name === "Away" && current.header?.away?.name && current.header?.away?.name !== "Away") {
    merged.header = { ...merged.header, away: { ...merged.header.away, name: current.header.away.name, short: current.header.away.short || current.header.away.name } };
  }

  // Preserve momentum/prediction if incoming doesn't have them
  if (incoming.momentum == null && current.momentum != null) merged.momentum = current.momentum;
  if (incoming.prediction == null && current.prediction != null) merged.prediction = current.prediction;

  return merged;
}

export default function MatchDetails() {
  const { id } = useParams();
  const matchId = Number(id);
  const { loggedIn } = useAuth();
  const { reportActivity } = useGamification();
  const { language, t } = useLanguage();
  const navigate = useNavigate();
  const [tab, setTab] = useState("Overview");
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // H2H pagination state
  const [h2hPage, setH2hPage] = useState(1);
  const [h2hLoading, setH2hLoading] = useState(false);
  const [h2hData, setH2hData] = useState(null);
  const [h2hMeta, setH2hMeta] = useState(null);
  const h2hRequestedRef = useRef(false);

  // Report match_view activity once per visit
  const activityReported = useRef(false);
  useEffect(() => {
    if (!loggedIn || !matchId || activityReported.current) return;
    activityReported.current = true;
    reportActivity({ type: 'match_view', targetId: matchId }).catch(() => {});
  }, [loggedIn, matchId, reportActivity]);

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

  // Fetch paginated H2H data
  const fetchH2H = useCallback((mid, page) => {
    setH2hLoading(true);
    api.getMatchH2H(mid, { page, limit: 10 })
      .then((res) => {
        // Try to use server-mapped H2H data if available
        const content = res?.MatchDetailData?.content || res?.content || res?.data;
        if (content?.h2h) {
          const mapped = mapMatchDetail(res);
          if (mapped?.h2h) {
            setH2hData(mapped.h2h);
          }
        }
        // Extract pagination metadata from response
        const meta = res?.pagination || res?.meta || res?.data?.pagination || null;
        setH2hMeta(meta);
      })
      .catch(() => {
        // Fallback: use embedded H2H from match detail
        setH2hData(null);
      })
      .finally(() => setH2hLoading(false));
  }, []);

  // Initial load + id change
  useEffect(() => {
    setTab("Overview");
    setDetail(null);
    setError(false);
    setLoading(true);
    setH2hData(null);
    setH2hMeta(null);
    setH2hPage(1);
    h2hRequestedRef.current = false;
    activityReported.current = false;
    fetchDetail(matchId);
  }, [matchId, fetchDetail]);

  // Fetch H2H paginated data when H2H tab is activated
  useEffect(() => {
    if (tab !== "H2H" || !matchId) return;
    if (!h2hRequestedRef.current) {
      h2hRequestedRef.current = true;
      fetchH2H(matchId, h2hPage);
    }
  }, [tab, matchId, h2hPage, fetchH2H]);

  useMatchSocket(matchId, (data) => {
    // Socket updates must never be allowed to replace this page with another
    // match's payload. Some backend versions broadcast match updates globally,
    // even when the client joined a specific room.
    const payloadId =
      data?.matchId ??
      data?.id ??
      data?.general?.matchId ??
      data?.MatchDetailData?.content?.general?.matchId ??
      data?.data?.matchId ??
      data?.data?.general?.matchId;

    if (payloadId != null && String(payloadId) !== String(matchId)) return;

    const mapped = mapMatchDetail(data);
    const mappedId = mapped?.general?.matchId;
    if (mappedId != null && String(mappedId) !== String(matchId)) return;

    if (mapped) {
      setDetail((current) => {
        // Ignore malformed/empty live packets instead of blanking the current
        // page while a real update is on its way.
        if (!current && !mapped) return current;
        // Deep-merge with current state to preserve stable data (lineups,
        // team names, player ratings) that socket packets often omit.
        // Only overwrite fields that the socket payload actually provides.
        return mergeMatchDetail(current, mapped);
      });
      setLoading(false);
    }
  });

  const h2hPrev = () => setH2hPage((p) => Math.max(1, p - 1));
  const h2hNext = () => setH2hPage((p) => p + 1);
  const h2hHasPrev = h2hPage > 1;
  const h2hHasNext = h2hMeta
    ? (h2hMeta.hasNextPage ?? (h2hMeta.page < h2hMeta.totalPages))
    : (h2hData?.matches?.length >= 10);

  const seoHome = getLocalizedName(detail?.header?.home, language);
  const seoAway = getLocalizedName(detail?.header?.away, language);
  useDocumentMeta(
    seoHome && seoAway ? t("seo.matchTitle", { home: seoHome, away: seoAway }) : undefined,
    seoHome && seoAway ? t("seo.matchDescription", { home: seoHome, away: seoAway }) : undefined,
  );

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

  const goBack = () => {
    // Return to where the person came from (Matches, a team, search…), not always Home.
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate("/");
  };

  if (error) {
    return (
      <ErrorState
        className="mt-6"
        title={t('match.couldNotLoad')}
        onRetry={() => { setError(false); setLoading(true); fetchDetail(matchId); }}
      >
        <button type="button" onClick={goBack} className="inline-flex min-h-11 items-center text-sm font-semibold text-[var(--color-emerald)] hover:underline">
          {t('common.back')}
        </button>
      </ErrorState>
    );
  }

  if (!detail) return null;

  const header = detail?.header ?? { home: {}, away: {}, status: {} };
  const stats = detail?.stats ?? [];
  const events = detail?.events ?? [];
  const lineups = detail?.lineups ?? null;
  const playerRatings = detail?.playerRatings ?? null;
  const momentum = detail?.momentum ?? null;
  const prediction = detail?.prediction ?? null;
  const h2h = h2hData || detail?.h2h || null;
  const facts = detail?.facts ?? null;
  const isLive = !!detail?.isLive;

  const homeShort = header?.home?.short ?? header?.home?.name ?? "Home";
  const awayShort = header?.away?.short ?? header?.away?.name ?? "Away";

  return (
    <div className="match-details-page">
      <BackButton fallback="/matches" className="match-details-back mb-1" />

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
            <div className="match-details-sections space-y-5">
              {/* 1. The one thing people can DO here comes first */}
              <Section title={t('match.yourPrediction')}>
                <UserPrediction
                  matchId={id}
                  home={header?.home ?? {}}
                  away={header?.away ?? {}}
                  status={header?.status ?? {}}
                />
              </Section>

              {/* 2. Key numbers */}
              <Section title={t('match.keyStats')} action={stats.length > 5 ? (
                <button type="button" onClick={() => setTab("Stats")} className="inline-flex min-h-9 items-center font-medium text-[var(--color-emerald)]">{t('profilex.seeAll')}</button>
              ) : null}>
                {stats.length > 0 ? (
                  stats.slice(0, 5).map((s, i) => <StatBar key={s?.key ?? i} stat={s} />)
                ) : (
                  <EmptyState message={t('match.noStats')} />
                )}
              </Section>

              {/* 3. Who is likely to win */}
              {prediction && (
                <Section title={<>{t('match.matchPrediction')}<InfoTip text={t('glossary.prediction')} /></>}>
                  <PredictionWidget prediction={prediction} homeShort={homeShort} awayShort={awayShort} />
                </Section>
              )}

              {/* 4. Momentum */}
              {momentum && momentum.length > 0 && (
                <Section title={<>{t('match.momentum')}<InfoTip text={t('glossary.momentum')} /></>}>
                  <MomentumChart data={momentum} homeShort={homeShort} awayShort={awayShort} />
                </Section>
              )}

              {/* 5. Where and when */}
              {facts?.matchInfo && (
                <Section>
                  <FactGroup name={facts.matchInfo.name} items={facts.matchInfo.items} />
                </Section>
              )}
            </div>
          )}

          {tab === "Stats" && (
            <div className="match-details-sections space-y-4">
              <LiveMatchCard
                facts={facts?.liveMatch}
                eventFeed={facts?.eventFeed}
                statusShort={header?.status?.short}
                isLive={isLive}
              />

              <div className="list-group p-4 sm:p-5">
                {stats.length ? (
                  stats.map((s, i) => <StatBar key={s?.key ?? i} stat={s} />)
                ) : (
                  <EmptyState message={t('match.noStats')} />
                )}
              </div>
            </div>
          )}

          {tab === "Lineups" && (
            <div className="list-group p-4 sm:p-5">
              {lineups ? (
                <Lineups
                  lineups={lineups}
                  ratings={playerRatings}
                  homeName={getLocalizedName(header?.home, language) || "Home"}
                  awayName={getLocalizedName(header?.away, language) || "Away"}
                />
              ) : (
                <EmptyState message={t('match.lineupsNotAvailable')} />
              )}
            </div>
          )}

          {tab === "Timeline" && (
            <div className="list-group p-4 sm:p-5">
              {events.length ? (
                <Timeline
                  events={events}
                  homeName={getLocalizedName(header?.home, language) || "Home"}
                />
              ) : (
                <EmptyState message={t('match.noEvents')} />
              )}
            </div>
          )}

          {tab === "Facts" && <FactsSection facts={facts} />}

          {tab === "H2H" && (
            <div>
              {h2hLoading && h2hPage > 1 ? (
                <div className="flex items-center justify-center py-10 text-[var(--color-muted)]">
                  <Loader2 className="w-5 h-5 animate-spin mr-2" />
                  <span className="text-sm">{t('match.loadingH2H')}</span>
                </div>
              ) : (
                <HeadToHead
                  data={h2h}
                  homeTeam={{ id: header?.home?.id, name: getLocalizedName(header?.home, language) }}
                  awayTeam={{ id: header?.away?.id, name: getLocalizedName(header?.away, language) }}
                />
              )}
              {/* H2H Pagination Controls */}
              {(h2hData?.matches?.length > 0 || h2hMeta) && (
                <div className="flex items-center justify-between mt-4">
                  <button
                    onClick={h2hPrev}
                    disabled={!h2hHasPrev || h2hLoading}
                    className="inline-flex items-center gap-1.5 min-h-11 rounded-full bg-white/[.07] px-4 py-2 text-sm font-semibold transition disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white/[.08]"
                  >
                    <ChevronLeft className="w-4 h-4 rtl:-scale-x-100" /> {t('common.previous')}
                  </button>
                  {h2hMeta && (
                    <span className="text-xs text-[var(--color-muted-dim)]">
                      {t('match.pageXOfY', { page: h2hMeta.page ?? h2hPage, total: h2hMeta.totalPages ? ` / ${h2hMeta.totalPages}` : '' })}
                    </span>
                  )}
                  <button
                    onClick={h2hNext}
                    disabled={!h2hHasNext || h2hLoading}
                    className="inline-flex items-center gap-1.5 min-h-11 rounded-full bg-white/[.07] px-4 py-2 text-sm font-semibold transition disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white/[.08]"
                  >
                    {t('common.next')} <ChevronRight className="w-4 h-4 rtl:-scale-x-100" />
                  </button>
                </div>
              )}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-[var(--color-muted)]">
      <div
        className="w-10 h-10 rounded-full flex items-center justify-center mb-3"
        style={{ background: "color-mix(in srgb, var(--color-white) 4%, transparent)" }}
      >
        <Clock className="w-5 h-5" />
      </div>
      <p className="text-sm">{message}</p>
    </div>
  );
}
