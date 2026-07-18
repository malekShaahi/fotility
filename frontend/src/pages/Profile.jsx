import GlassCard from "@/components/ui/GlassCard";

export default function Profile() {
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

      <div
        className="rounded-2xl p-6 text-center"
        style={{
          background: "rgba(255,255,255,0.03)",
          border: "1px solid rgba(255,255,255,0.07)",
        }}
      >
        <div
          className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3"
          style={{ background: "rgba(255,255,255,0.04)" }}
        >
          <span className="text-lg">🔐</span>
        </div>
        <p className="text-sm text-[var(--color-muted)]">Soon.</p>
      </div>
    </div>
  );
}
