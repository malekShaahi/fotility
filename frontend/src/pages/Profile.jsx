import GlassCard from "@/components/ui/GlassCard";
import { FiSun, FiMoon, FiMonitor } from "react-icons/fi";
import { useTheme } from "@/context/ThemeContext";

const options = [
  { value: "light", label: "Light", Icon: FiSun },
  { value: "dark", label: "Dark", Icon: FiMoon },
  { value: "system", label: "System", Icon: FiMonitor },
];

export default function Profile() {
  const { theme, mode, setMode } = useTheme();
  const CurrentIcon = theme === "light" ? FiSun : FiMoon;

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold tracking-tight mb-6">Profile</h1>

      <GlassCard className="p-6 mb-6 flex items-center gap-4" tilt={false}>
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{ background: "linear-gradient(135deg, var(--color-violet), var(--color-electric))" }}>
          <span className="text-2xl">👤</span>
        </div>
        <div>
          <div className="font-display text-lg font-semibold">Guest Fan</div>
          <div className="text-sm text-[var(--color-muted)]">Sign in to follow leagues and teams</div>
        </div>
      </GlassCard>

      <GlassCard className="p-4 mb-6" tilt={false}>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl glass flex items-center justify-center">
            <CurrentIcon className="w-[17px] h-[17px] text-[var(--color-emerald)]" />
          </div>
          <div>
            <div className="text-sm font-medium">Appearance</div>
            <div className="text-xs text-[var(--color-muted)]">
              {mode === "system" ? `System (${theme})` : `${theme[0].toUpperCase()}${theme.slice(1)} mode`}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Color theme">
          {options.map(({ value, label, Icon }) => {
            const selected = mode === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => setMode(value)}
                aria-pressed={selected}
                className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-medium transition-[background-color,color,border-color,transform] duration-200 active:scale-[0.98]"
                style={{
                  background: selected ? "rgba(18,226,154,0.14)" : "color-mix(in srgb, var(--color-white) 4%, transparent)",
                  border: `1px solid ${selected ? "rgba(18,226,154,0.38)" : "color-mix(in srgb, var(--color-white) 8%, transparent)"}`,
                  color: selected ? "var(--color-emerald)" : "var(--color-muted)",
                }}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden /> {label}
              </button>
            );
          })}
        </div>
      </GlassCard>

      <div className="rounded-2xl p-6 text-center" style={{ background: "color-mix(in srgb, var(--color-white) 4%, transparent)", border: "1px solid color-mix(in srgb, var(--color-white) 8%, transparent)" }}>
        <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3" style={{ background: "color-mix(in srgb, var(--color-white) 5%, transparent)" }}><span className="text-lg">🔐</span></div>
        <p className="text-sm text-[var(--color-muted)]">Soon.</p>
      </div>
    </div>
  );
}
