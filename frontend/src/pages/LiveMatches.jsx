import { useEffect, useState, useCallback } from "react";
import { Radio } from "lucide-react";
import { api } from "@/services/api";
import { mapMatch } from "@/services/mappers";
import MatchCard from "@/components/ui/MatchCard";
import GlassCard from "@/components/ui/GlassCard";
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
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);

  const handleLiveUpdate = useCallback((rawList) => {
    const mapped = (Array.isArray(rawList) ? rawList : [])
      .map(mapMatch)
      .filter(Boolean);
    setMatches(mapped);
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
        })
        .catch(() => {
          if (!alive) return;
          setMatches([]);
        })
        .finally(() => {
          if (alive) setLoading(false);
        });

    load();
    const t = setInterval(load, 30000);

    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold mb-6">Live Matches</h1>

      {loading ? (
        <div className="py-16 text-center text-sm text-[var(--color-muted)]">
          Loading live matches…
        </div>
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
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.08)",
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
              No live matches right now.
            </p>
            <p className="text-xs text-[var(--color-muted)] mt-1">
              Check back soon — we refresh automatically.
            </p>
          </div>
        </GlassCard>
      )}
    </div>
  );
}
