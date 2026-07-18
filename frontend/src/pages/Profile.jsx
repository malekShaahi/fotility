import GlassCard from "@/components/ui/GlassCard";
import { FiSun, FiMoon } from "react-icons/fi";
import { useTheme } from "@/context/ThemeContext";

export default function Profile() {
  const { theme, toggleTheme } = useTheme();
  return (
    <div>
      <h1 className="font-display text-2xl font-semibold tracking-tight mb-6">
        Profile
      </h1>

      <GlassCard className="p-6 mb-6 flex items-center gap-4" style={{}}>
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center"
          style={{
            background:
              "linear-gradient(135deg, var(--color-violet), var(--color-electric))",
          }}
        >
          <span className="text-2xl">👤</span>
        </div>
        <div>
          <div className="font-display text-lg font-semibold">Guest Fan</div>
          <div className="text-sm text-[var(--color-muted)]">
            Sign in to follow leagues and teams
          </div>
        </div>
      </GlassCard>

      <GlassCard className="p-4 mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl glass flex items-center justify-center">
            {theme === "light" ? (
              <FiSun className="w-[17px] h-[17px] text-[var(--color-emerald)]" />
            ) : (
              <FiMoon className="w-[17px] h-[17px] text-[var(--color-emerald)]" />
            )}
          </div>
          <div>
            <div className="text-sm font-medium">Appearance</div>
            <div className="text-xs text-[var(--color-muted)]">
              {theme === "light" ? "Light" : "Dark"} mode
            </div>
          </div>
        </div>
        <button
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="relative w-12 h-7 rounded-full transition-colors"
          style={{
            background:
              theme === "light"
                ? "var(--color-emerald)"
                : "color-mix(in srgb, var(--color-white) 12%, transparent)",
          }}
        >
          <span
            className="absolute top-0.5 w-6 h-6 rounded-full bg-white shadow transition-transform"
            style={{
              transform:
                theme === "light" ? "translateX(22px)" : "translateX(2px)",
            }}
          />
        </button>
      </GlassCard>

      <div
        className="rounded-2xl p-6 text-center"
        style={{
          background: "color-mix(in srgb, var(--color-white) 4%, transparent)",
          border: "1px solid color-mix(in srgb, var(--color-white) 8%, transparent)",
        }}
      >
        <div
          className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3"
          style={{ background: "color-mix(in srgb, var(--color-white) 5%, transparent)" }}
        >
          <span className="text-lg">🔐</span>
        </div>
        <p className="text-sm text-[var(--color-muted)]">Soon.</p>
      </div>
    </div>
  );
}
