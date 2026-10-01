import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, Palette, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { api, responseMessage } from '@/services/api'
import { useLanguage } from '@/context/LanguageContext'
import { friendlyMessage } from '@/utils/friendlyError'
import { useToast } from '@/context/ToastContext'
import ConfirmModal from '@/components/ui/ConfirmModal'
import Section from '@/components/ui/Section'
import { ListRow } from '@/components/profile/ListGroup'

const themesFrom = (response) => response?.themes || response?.data?.themes || (Array.isArray(response?.data) ? response.data : [])
const gradientCss = (gradient) => {
  const g = gradient || {}
  const stops = [g.color1 || '#30d158', g.color2 || '#0a84ff', g.color3].filter(Boolean)
  return `linear-gradient(${g.deg || '135'}deg, ${stops.join(', ')})`
}

const SURFACE_FIELDS = ['background', 'surface', 'surface2', 'elevated', 'border']
const ACCENT_FIELDS = ['primary', 'secondary', 'accent', 'highlight', 'danger', 'warning']
const DEFAULT_FORM = {
  themeName: '', background: '#0A0707', surface: '#120C0C', surface2: '#1A1010', elevated: '#211414', border: '#352020',
  primary: '#FF4D4D', secondary: '#FF7A18', accent: '#FFD166', highlight: '#FFB703', danger: '#FFB703', warning: '#FFB703',
  gradient: { deg: '135', color1: '#FF4D4D', color2: '#FF7A18', color3: '#FFD166' },
}

/** One "label + swatch + hex input" row, reused for every colour field. */
function ColorField({ label, value, onChange }) {
  return (
    <label className="block">
      <span className="mb-1 flex items-center gap-1.5 text-xs text-[var(--color-muted)]">
        <span className="color-swatch" style={{ background: value }} />
        {label}
      </span>
      <input value={value} onChange={onChange} className="admin-input" spellCheck={false} autoCapitalize="none" />
    </label>
  )
}

function CreateThemeForm({ busy, onSubmit, onCancel }) {
  const { t } = useLanguage()
  const [form, setForm] = useState({ ...DEFAULT_FORM })
  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))
  const setGradient = (key) => (e) => setForm((prev) => ({ ...prev, gradient: { ...prev.gradient, [key]: e.target.value } }))

  const submit = (e) => {
    e.preventDefault()
    if (!form.themeName.trim()) return
    onSubmit({ ...form, themeName: form.themeName.trim() }).then(() => setForm({ ...DEFAULT_FORM }))
  }

  return (
    <form onSubmit={submit} className="list-group mt-3 space-y-4 p-4">
      <label className="block">
        <span className="mb-1 block text-xs text-[var(--color-muted)]">{t('adminx.themeName')} *</span>
        <input value={form.themeName} onChange={set('themeName')} className="admin-input" required placeholder={t('adminx.themeNamePlaceholder')} />
      </label>

      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-[var(--color-muted-dim)]">{t('adminx.surfaceColors')}</p>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {SURFACE_FIELDS.map((key) => <ColorField key={key} label={t(`adminx.color${key[0].toUpperCase()}${key.slice(1)}`)} value={form[key]} onChange={set(key)} />)}
        </div>
      </div>

      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-[var(--color-muted-dim)]">{t('adminx.accentColors')}</p>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {ACCENT_FIELDS.map((key) => <ColorField key={key} label={t(`adminx.color${key[0].toUpperCase()}${key.slice(1)}`)} value={form[key]} onChange={set(key)} />)}
        </div>
      </div>

      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-[var(--color-muted-dim)]">{t('adminx.gradient')}</p>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <label className="block">
            <span className="mb-1 block text-xs text-[var(--color-muted)]">{t('adminx.gradientAngle')}</span>
            <input value={form.gradient.deg} onChange={setGradient('deg')} className="admin-input" inputMode="numeric" />
          </label>
          {['color1', 'color2', 'color3'].map((key, i) => (
            <ColorField key={key} label={t('adminx.gradientColor', { n: i + 1 })} value={form.gradient[key]} onChange={setGradient(key)} />
          ))}
        </div>
        <div className="mt-2.5 h-11 rounded-xl" style={{ background: gradientCss(form.gradient) }} />
      </div>

      <div className="flex justify-end gap-2 pt-1">
        <button type="button" onClick={onCancel} disabled={busy} className="admin-btn">{t('dialog.cancel')}</button>
        <button type="submit" disabled={busy || !form.themeName.trim()} className="admin-btn admin-btn-solid">
          {busy ? t('adminx.creatingTheme') : t('adminx.createTheme')}
        </button>
      </div>
    </form>
  )
}

export default function ThemeManagement() {
  const { t } = useLanguage()
  const toast = useToast()
  const [themes, setThemes] = useState([])
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const loadThemes = useCallback(async () => {
    setLoading(true); setError('')
    try { setThemes(themesFrom(await api.getThemes())) }
    catch (err) { setError(friendlyMessage(err)) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { loadThemes() }, [loadThemes])

  const handleCreate = async (payload) => {
    setBusy('create'); setError('')
    try {
      const data = await api.createTheme(payload)
      toast.success(responseMessage(data, t('adminx.themeCreated')))
      setShowCreate(false)
      await loadThemes()
    } catch (err) { setError(friendlyMessage(err)) }
    finally { setBusy('') }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleteBusy(true); setDeleteError('')
    try {
      await api.deleteTheme(deleteTarget)
      toast.success(t('adminx.themeDeleted', { name: deleteTarget }))
      setDeleteTarget(null)
      await loadThemes()
    } catch (err) { setDeleteError(friendlyMessage(err)) }
    finally { setDeleteBusy(false) }
  }

  return (
    <Section
      title={t('adminx.themeManagement')}
      action={
        <div className="flex items-center gap-1">
          <button type="button" onClick={loadThemes} disabled={loading} aria-label={t('common.refresh')} className="grid h-9 w-9 place-items-center rounded-full text-[var(--color-muted)] transition hover:bg-white/10 disabled:opacity-60">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => { setShowCreate((v) => !v); setError('') }} className="admin-action gap-1.5 text-[var(--color-emerald)]">
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">{t('adminx.createTheme')}</span>
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showCreate ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
        </div>
      }
      flush
    >
      <div className="p-4 sm:p-5">
        <p className="text-xs text-[var(--color-muted)]">{t('adminx.themeManagementDesc')}</p>
        {error && <p role="alert" className="mt-3 rounded-xl bg-red-500/10 p-3 text-sm text-[var(--color-red)]">{error}</p>}

        <AnimatePresence>
          {showCreate && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }} className="overflow-hidden">
              <CreateThemeForm busy={busy === 'create'} onSubmit={handleCreate} onCancel={() => setShowCreate(false)} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="border-t border-[color-mix(in_srgb,var(--color-white)_10%,transparent)]">
        {loading ? (
          <div className="space-y-2 p-4">{[1, 2, 3].map((i) => <div key={i} className="skeleton h-14 w-full rounded-xl" />)}</div>
        ) : themes.length > 0 ? (
          <div>
            {themes.map((theme, index) => {
              const name = theme?.themeName || `Theme ${index + 1}`
              return (
                <ListRow
                  key={name}
                  leading={<span className="h-10 w-10 shrink-0 rounded-full" style={{ background: gradientCss(theme?.gradient) }} />}
                  label={name}
                  description={theme?.gradient ? t('adminx.gradientDeg', { deg: theme.gradient.deg }) : t('adminx.noGradient')}
                  chevron={false}
                  trailing={
                    <button
                      type="button"
                      onClick={() => { setDeleteError(''); setDeleteTarget(name) }}
                      aria-label={t('adminx.deleteTheme')}
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[var(--color-muted)] transition hover:bg-red-500/10 hover:text-[var(--color-red)]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  }
                />
              )
            })}
          </div>
        ) : (
          <div className="px-4 py-10 text-center">
            <Palette className="mx-auto mb-2 h-6 w-6 text-[var(--color-muted-dim)]" aria-hidden="true" />
            <p className="text-sm text-[var(--color-muted)]">{t('adminx.emptyThemes')}</p>
          </div>
        )}
      </div>

      <ConfirmModal
        open={!!deleteTarget}
        title={t('adminx.deleteThemeTitle', { name: deleteTarget || '' })}
        description={t('adminx.deleteThemeDesc', { name: deleteTarget || '' })}
        confirmLabel={t('adminx.deleteTheme')}
        danger
        busy={deleteBusy}
        error={deleteError}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </Section>
  )
}
