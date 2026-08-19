import { useEffect, useState, useCallback } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Palette, Plus, RefreshCw, Trash2, ChevronDown, X } from 'lucide-react'
import GlassCard from '@/components/ui/GlassCard'
import { api, responseMessage } from '@/services/api'
import ConfirmModal from '@/components/ui/ConfirmModal'

const themesFrom = (response) => response?.themes || response?.data?.themes || (Array.isArray(response?.data) ? response.data : [])

/** Gradient preview swatch used in admin list items */
function GradientPreview({ gradient, size = 'sm' }) {
  const deg = gradient?.deg || '135'
  const c1 = gradient?.color1 || '#12e29a'
  const c2 = gradient?.color2 || '#3e7bfa'
  const c3 = gradient?.color3 || ''
  const colors = c3 ? `${c1}, ${c2}, ${c3}` : `${c1}, ${c2}`
  const dim = size === 'lg' ? 'h-12 w-12' : 'h-8 w-8'
  return (
    <div
      className={`shrink-0 rounded-full ${dim} border border-white/10 shadow-lg`}
      style={{ background: `linear-gradient(${deg}deg, ${colors})` }}
    />
  )
}

/** Create theme form — all the color fields */
const DEFAULT_FORM = {
  themeName: '',
  background: '#0A0707',
  surface: '#120C0C',
  surface2: '#1A1010',
  elevated: '#211414',
  border: '#352020',
  primary: '#FF4D4D',
  secondary: '#FF7A18',
  accent: '#FFD166',
  highlight: '#FFB703',
  danger: '#FFB703',
  warning: '#FFB703',
  gradient: { deg: '135', color1: '#FF4D4D', color2: '#FF7A18', color3: '#FFD166' },
}

function CreateThemeForm({ busy, onSubmit, onCancel }) {
  const [form, setForm] = useState({ ...DEFAULT_FORM })

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))
  const setGradient = (key) => (e) =>
    setForm((prev) => ({ ...prev, gradient: { ...prev.gradient, [key]: e.target.value } }))

  const submit = (e) => {
    e.preventDefault()
    const payload = {
      themeName: form.themeName.trim(),
      background: form.background,
      surface: form.surface,
      surface2: form.surface2,
      elevated: form.elevated,
      border: form.border,
      primary: form.primary,
      secondary: form.secondary,
      accent: form.accent,
      highlight: form.highlight,
      danger: form.danger,
      warning: form.warning,
      gradient: {
        deg: form.gradient.deg,
        color1: form.gradient.color1,
        color2: form.gradient.color2,
        color3: form.gradient.color3,
      },
    }
    onSubmit(payload).then(() => setForm({ ...DEFAULT_FORM }))
  }

  const fieldClass = 'admin-input'
  const colorRow = 'grid grid-cols-2 gap-2 sm:grid-cols-3'

  return (
    <form onSubmit={submit} className="mt-4 space-y-4 rounded-xl border border-white/5 bg-white/[.02] p-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-sm font-semibold">New Theme</h3>
        <button type="button" onClick={onCancel} className="rounded-lg p-1 text-[var(--color-muted)] hover:bg-white/10"><X className="h-4 w-4" /></button>
      </div>

      <div>
        <label className="mb-1 block text-xs text-[var(--color-muted)]">Theme name *</label>
        <input value={form.themeName} onChange={set('themeName')} className={fieldClass} required placeholder="e.g. Inferno" />
      </div>

      <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-muted-dim)]">Surface Colors</p>
      <div className={colorRow}>
        {[['background', 'Background'], ['surface', 'Surface'], ['surface2', 'Surface 2']].map(([key, label]) => (
          <div key={key}>
            <label className="mb-1 flex items-center gap-1.5 text-xs text-[var(--color-muted)]">
              {label}
              <span className="inline-block h-3.5 w-3.5 rounded border border-white/10" style={{ background: form[key] }} />
            </label>
            <input value={form[key]} onChange={set(key)} className={fieldClass} />
          </div>
        ))}
        {[['elevated', 'Elevated'], ['border', 'Border']].map(([key, label]) => (
          <div key={key}>
            <label className="mb-1 flex items-center gap-1.5 text-xs text-[var(--color-muted)]">
              {label}
              <span className="inline-block h-3.5 w-3.5 rounded border border-white/10" style={{ background: form[key] }} />
            </label>
            <input value={form[key]} onChange={set(key)} className={fieldClass} />
          </div>
        ))}
      </div>

      <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-muted-dim)]">Accent Colors</p>
      <div className={colorRow}>
        {[['primary', 'Primary'], ['secondary', 'Secondary'], ['accent', 'Accent']].map(([key, label]) => (
          <div key={key}>
            <label className="mb-1 flex items-center gap-1.5 text-xs text-[var(--color-muted)]">
              {label}
              <span className="inline-block h-3.5 w-3.5 rounded border border-white/10" style={{ background: form[key] }} />
            </label>
            <input value={form[key]} onChange={set(key)} className={fieldClass} />
          </div>
        ))}
        {[['highlight', 'Highlight'], ['danger', 'Danger'], ['warning', 'Warning']].map(([key, label]) => (
          <div key={key}>
            <label className="mb-1 flex items-center gap-1.5 text-xs text-[var(--color-muted)]">
              {label}
              <span className="inline-block h-3.5 w-3.5 rounded border border-white/10" style={{ background: form[key] }} />
            </label>
            <input value={form[key]} onChange={set(key)} className={fieldClass} />
          </div>
        ))}
      </div>

      <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-muted-dim)]">Gradient</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs text-[var(--color-muted)]">Angle (deg)</label>
          <input value={form.gradient.deg} onChange={setGradient('deg')} className={fieldClass} />
        </div>
        {['color1', 'color2', 'color3'].map((key) => (
          <div key={key}>
            <label className="mb-1 flex items-center gap-1.5 text-xs text-[var(--color-muted)]">
              {key === 'color1' ? 'Color 1' : key === 'color2' ? 'Color 2' : 'Color 3'}
              <span className="inline-block h-3.5 w-3.5 rounded border border-white/10" style={{ background: form.gradient[key] }} />
            </label>
            <input value={form.gradient[key]} onChange={setGradient(key)} className={fieldClass} />
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2 pt-1">
        <div
          className="h-10 w-full rounded-xl border border-white/10"
          style={{
            background: `linear-gradient(${form.gradient.deg}deg, ${form.gradient.color1}, ${form.gradient.color2}${form.gradient.color3 ? `, ${form.gradient.color3}` : ''})`,
          }}
        />
      </div>

      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} disabled={busy} className="rounded-xl bg-white/7 px-3.5 py-2.5 text-sm font-medium hover:bg-white/10">
          Cancel
        </button>
        <button
          type="submit"
          disabled={busy || !form.themeName.trim()}
          className="rounded-xl bg-[var(--color-primary-a12)] px-3.5 py-2.5 text-sm font-medium text-[var(--color-emerald)] hover:bg-[var(--color-primary-a18)]"
        >
          {busy ? 'Creating...' : 'Create Theme'}
        </button>
      </div>
    </form>
  )
}

export default function ThemeManagement() {
  const [themes, setThemes] = useState([])
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const loadThemes = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await api.getThemes()
      setThemes(themesFrom(response))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadThemes() }, [loadThemes])

  const handleCreate = async (payload) => {
    setBusy('create')
    setError('')
    setMessage('')
    try {
      const data = await api.createTheme(payload)
      setMessage(responseMessage(data, 'Theme created.'))
      setShowCreate(false)
      await loadThemes()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy('')
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleteBusy(true)
    setDeleteError('')
    try {
      await api.deleteTheme(deleteTarget)
      setMessage(`Theme "${deleteTarget}" deleted.`)
      setDeleteTarget(null)
      await loadThemes()
    } catch (err) {
      setDeleteError(err.message)
    } finally {
      setDeleteBusy(false)
    }
  }

  return (
    <GlassCard className="p-5 sm:p-6" tilt={false}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--color-accent-a12)] text-[var(--color-violet)]">
            <Palette />
          </span>
          <div>
            <h2 className="font-display text-lg font-semibold">Theme management</h2>
            <p className="text-xs text-[var(--color-muted)]">Create, preview and delete custom themes.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={loadThemes}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/5 px-3 py-2 text-sm text-[var(--color-emerald)] transition hover:bg-white/10 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button
            onClick={() => { setShowCreate(!showCreate); setError(''); setMessage('') }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-primary-a12)] px-3 py-2.5 text-sm font-medium text-[var(--color-emerald)] transition hover:bg-[var(--color-primary-a18)]"
          >
            <Plus className="h-4 w-4" /> Create Theme
          </button>
        </div>
      </div>

      {/* Messages */}
      {error && <p className="mt-3 rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
      {message && <p className="mt-3 rounded-xl bg-emerald-500/10 p-3 text-sm text-[var(--color-emerald)]">{message}</p>}

      {/* Collapsible create form */}
      <AnimatePresence>
        {showCreate && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <CreateThemeForm
              busy={busy === 'create'}
              onSubmit={handleCreate}
              onCancel={() => setShowCreate(false)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Theme list */}
      <div className="mt-5 space-y-2">
        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="skeleton h-16 w-full rounded-xl" />
            ))}
          </div>
        ) : themes.length > 0 ? (
          themes.map((theme, index) => {
            const name = theme?.themeName || `Theme ${index + 1}`
            return (
              <div
                key={name}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[.035] p-3.5"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <GradientPreview gradient={theme?.gradient} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{name}</p>
                    <p className="truncate text-xs text-[var(--color-muted)]">
                      {theme?.gradient ? `${theme.gradient.deg}deg gradient` : 'No gradient'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => { setDeleteError(''); setDeleteTarget(name) }}
                  className="shrink-0 rounded-lg p-2 text-[var(--color-muted)] transition hover:bg-red-500/10 hover:text-red-300"
                  title={`Delete ${name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            )
          })
        ) : (
          <div className="rounded-xl border border-dashed border-white/10 py-10 text-center">
            <Palette className="mx-auto mb-2 text-xl text-[var(--color-muted-dim)]" />
            <p className="text-sm text-[var(--color-muted)]">No custom themes yet. Click "Create Theme" to add one.</p>
          </div>
        )}
      </div>

      {/* Delete confirmation modal */}
      <ConfirmModal
        open={!!deleteTarget}
        title={`Delete "${deleteTarget || ''}"?`}
        description={`This will permanently remove the "${deleteTarget || ''}" theme. This action cannot be undone.`}
        confirmLabel="Delete theme"
        danger
        busy={deleteBusy}
        error={deleteError}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </GlassCard>
  )
}
