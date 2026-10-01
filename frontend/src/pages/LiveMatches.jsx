import { useEffect, useState, useCallback } from "react";
import { Radio } from "lucide-react";
import { api } from "@/services/api";
import { mapMatch } from "@/services/mappers";
import MatchCard from "@/components/ui/MatchCard";
import GlassCard from "@/components/ui/GlassCard";
import ErrorState from "@/components/ui/ErrorState";
import { Link } from "react-router-dom";
import { useLanguage } from "@/context/LanguageContext";
import { friendlyMessage } from "@/utils/friendlyError";
import useLiveMatchesSocket from "@/hooks/useLiveMatchesSocket";

/**
 * Live matches page.
 *
 * Primary data source is the WebSocket (the backend pushes the full live list
 * every ~20s). HTTP polling at 30s is kept as a fallback so the page still
 * updates if the socket is unreachable / not yet connected.
 *
 * The socket payload is the same shape that the Home hero consumes — an array
 * of raw match objects — so we map it with the same `mapMatch` helper.
 */
export default function LiveMatches() {
  const { t } = useLanguage();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const handleLiveUpdate = useCallback((rawList) => {
    const mapped = (Array.isArray(rawList) ? rawList : [])
      .map(mapMatch)
      .filter(Boolean);
    setMatches(mapped);
    setError('');
    setLoading(false);
  }, []);

  // Real-time updates — replaces the score/minute/status in place.
  useLiveMatchesSocket(handleLiveUpdate);

  useEffect(() => {
    let alive = true;

    // Initial fetch + fallback polling. Once the socket starts pushing, every
    // tick of the poll is harmless: the result is mapped to the same shape
    // and `setMatches` will deduplicate by reference equality of fields
    // thanks to MatchCard's memo.
    const load = () =>
      api
        .getLiveMatches()
        .then((d) => {
          if (!alive) return;
          setMatches((d?.liveMatches ?? []).map(mapMatch).filter(Boolean));
          setError('');
        })
        .catch((e) => {
          if (!alive) return;
          // Keep showing the last known matches if a background refresh fails;
          // only show an error when there is nothing to show.
          setError(friendlyMessage(e, t('pages.liveFailed')));
        })
        .finally(() => {
          if (alive) setLoading(false);
        });

    load();
    const timer = setInterval(load, 30000);

    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [reloadKey, t]);

  return (
    <div>
      <div className="mb-6 flex items-baseline justify-between gap-3">
        <h1 className="large-title">{t("pages.live")}</h1>
        {matches.length > 0 && <p className="text-sm font-medium text-[var(--color-red)]">{t("pages.liveCount", { count: matches.length })}</p>}
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-[var(--color-muted)]">
          {t("pages.liveLoading")}
        </div>
      ) : error && !matches.length ? (
        <ErrorState title={t("pages.liveFailed")} message={error} onRetry={() => { setLoading(true); setReloadKey((n) => n + 1); }} />
      ) : matches.length ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {matches.map((m) => (
            <MatchCard key={m.id} match={m} />
          ))}
        </div>
      ) : (
        <GlassCard
          tilt={false}
          className="p-10 flex flex-col items-center justify-center gap-4 text-center"
        >
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center"
            style={{
              background: "color-mix(in srgb, var(--color-white) 4%, transparent)",
              border: "1px solid color-mix(in srgb, var(--color-white) 8%, transparent)",
              color: "var(--color-muted)",
              marginTop: 0,
              marginBottom: "1rem",
              marginLeft: "auto",
              marginRight: "auto",
            }}
            aria-hidden
          >
            <Radio className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--color-white)]">
              {t("pages.liveNone")}
            </p>
            <p className="text-xs text-[var(--color-muted)] mt-1">
              {t("pages.liveNoneHint")}
            </p>
            <Link to="/matches" className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-[var(--color-emerald)] hover:underline">{t("pages.seeTodaysMatches")}</Link>
          </div>
        </GlassCard>
      )}
    </div>
  );
}
