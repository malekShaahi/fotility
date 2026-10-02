import { memo } from "react";
import { useNavigate } from "react-router-dom";
import SectionHeader from "@/components/ui/SectionHeader";
import GlassCard from "@/components/ui/GlassCard";
import { getLeagueIcon } from "@/utils/leagueIcons";
import { useLanguage } from "@/context/LanguageContext";

function FeaturedLeagues({ leagues }) {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const list = Array.isArray(leagues) ? leagues : [];
  return (
    <section className="mb-8">
      <SectionHeader title={t("common.featuredLeagues")} to="/leagues" />
      <div className="flex gap-4 overflow-x-auto pb-2 -mx-4 px-4 lg:mx-0 lg:px-0 scrollbar-none">
        {list.map((l) => {
          const Icon = getLeagueIcon(l?.name);
          return (
            <GlassCard
              key={l?.id ?? l?.leagueId}
              tilt={false}
              onClick={() => (l?.id ?? l?.leagueId) != null && navigate(`/leagues/${l?.id ?? l?.leagueId}`)}
              whileTap={{ scale: 0.96 }}
              className="w-[152px] shrink-0 cursor-pointer group"
            >
              <div className="flex flex-col items-center justify-center px-5 py-6 text-center gap-4">
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-300 group-hover:scale-110"
                  style={{
                    background:
                      "linear-gradient(145deg, var(--color-primary-a16), var(--color-primary-a4))",
                    border: "1px solid var(--color-primary-a22)",
                  }}
                >
                  <Icon
                    className="w-7 h-7"
                    style={{ color: "var(--color-emerald)" }}
                  />
                </div>
                <div className="w-full">
                  <div className="text-sm font-semibold leading-snug transition-colors duration-200 group-hover:text-[var(--color-emerald)]">
                    {l?.name}
                  </div>
                  <div className="text-xs text-[var(--color-muted-dim)] mt-1">
                    {l?.country}
                  </div>
                </div>
              </div>
            </GlassCard>
          );
        })}
      </div>
    </section>
  );
}

/** Leagues rarely change — skip re-render on Home's live-score ticks. */
export default memo(FeaturedLeagues);
