import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Check, ChevronLeft, Info, KeyRound, LogOut, Mail, Monitor, Moon, Palette, RefreshCw, Shield,
  Smartphone, Sun, Trash2, User,
} from 'lucide-react'
import { api } from '@/services/api'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/context/ThemeContext'
import { useLanguage } from '@/context/LanguageContext'
import { useToast } from '@/context/ToastContext'
import { friendlyMessage } from '@/utils/friendlyError'
import { Field, Notice, Submit } from '@/components/auth/AuthLayout'
import ConfirmModal from '@/components/ui/ConfirmModal'
import ErrorState from '@/components/ui/ErrorState'
import CustomThemeSelector from '@/components/profile/CustomThemeSelector'
import { ListGroup, ListRow } from './ListGroup'
import { accountStatus, isAdmin, isVerifiedUser, sessionsFrom, userUsername } from './profileHelpers'

/* ── A form on its own screen ── */
function FormPage({ description, children, onSubmit, button }) {
  const { t } = useLanguage()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const submit = async (event) => {
    event.preventDefault()
    setBusy(true); setError(''); setSuccess('')
    try { setSuccess((await onSubmit(new FormData(event.currentTarget))) || t('common.saved')) }
    catch (reason) { setError(friendlyMessage(reason)) }
    finally { setBusy(false) }
  }
  return (
    <form onSubmit={submit} className="list-group p-5">
      {description && <p className="text-sm leading-relaxed text-[var(--color-muted)]">{description}</p>}
      {children}
      <Notice error={error} success={success} />
      <Submit disabled={busy}>{busy ? t('common.saving') : (button || t('profile.saveChanges'))}</Submit>
    </form>
  )
}

/* ── Theme picker (light / dark / system) as a 3-way choice ── */
function ThemeChoice() {
  const { mode, setMode } = useTheme()
  const { t } = useLanguage()
  const options = [
    { key: 'light', label: t('profile.themeLight'), icon: Sun },
    { key: 'dark', label: t('profile.themeDark'), icon: Moon },
    { key: 'system', label: t('profile.themeSystem'), icon: Monitor },
  ]
  return (
    <ListGroup title={t('profile.appearance')} footer={t('profile.appearanceDesc')}>
      {options.map(({ key, label, icon }) => (
        <ListRow
          key={key}
          icon={icon}
          tint={key === 'light' ? 'orange' : key === 'dark' ? 'purple' : 'gray'}
          label={label}
          onClick={() => setMode(key)}
          chevron={false}
          trailing={mode === key ? <Check className="h-5 w-5 text-[var(--color-emerald)]" aria-hidden="true" /> : null}
        />
      ))}
    </ListGroup>
  )
}

/* ── Signed-in devices ── */
function DevicesPage({ sessions, loading, error, onReload, onRemove }) {
  const { t } = useLanguage()
  if (error && !sessions.length) return <ErrorState message={error} onRetry={onReload} />
  return (
    <div className="space-y-4">
      <p className="px-1 text-sm text-[var(--color-muted)]">{t('profilex.devicesDesc')}</p>
      {loading ? (
        <div className="space-y-2" aria-busy="true">{[1, 2, 3].map((i) => <div key={i} className="skeleton h-16 w-full rounded-2xl" />)}</div>
      ) : (
        <ListGroup>
          {sessions.length === 0 && <ListRow label={t('profile.noSessions')} chevron={false} />}
          {sessions.map((session, index) => {
            const id = session?._id || session?.id || session?.sessionId
            const device = session?.device?.model || t('profile.unknownDevice')
            const app = `${session?.browser?.name || t('profile.unknownBrowser')} ${session?.browser?.version || ''}`.trim()
            const os = session?.os?.name || t('profile.unknownOS')
            return (
              <ListRow
                key={id || index}
                icon={Smartphone}
                tint="blue"
                label={device}
                description={`${app} · ${os}`}
                chevron={false}
                trailing={id ? (
                  <button
                    type="button"
                    onClick={() => onRemove(id)}
                    className="inline-flex min-h-9 items-center rounded-full bg-white/[.07] px-3 text-xs font-semibold text-[var(--color-red)] transition hover:bg-red-500/15"
                  >
                    {t('profilex.signOutDevice')}
                  </button>
                ) : null}
              />
            )
          })}
        </ListGroup>
      )}
      <button
        type="button"
        onClick={onReload}
        disabled={loading}
        className="mx-auto flex min-h-11 items-center gap-2 text-sm font-semibold text-[var(--color-emerald)] disabled:opacity-60"
      >
        <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" /> {t('common.refresh')}
      </button>
    </div>
  )
}

const SECTION_TITLES = {
  username: 'profile.changeUsername',
  email: 'profile.changeEmailTitle',
  password: 'profile.changePasswordTitle',
  appearance: 'profilex.themeAndColours',
  devices: 'profilex.devices',
  info: 'profile.accountInformation',
}

export default function ProfileSettings({ section, onOpenSection, onCloseSection }) {
  const { user, setUser, logout, sessions: liveSessions, setSessions } = useAuth()
  const { mode } = useTheme()
  const { t, language } = useLanguage()
  const toast = useToast()
  const navigate = useNavigate()

  const [sessionsError, setSessionsError] = useState('')
  const [sessionsLoading, setSessionsLoading] = useState(false)
  const [logoutOpen, setLogoutOpen] = useState(false)
  const [logoutBusy, setLogoutBusy] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  // The list lives in AuthContext so the socket events (delete_session, sessions_onlogin,
  // logout_sessions) keep it current; the HTTP fetch below only seeds / refreshes it.
  const sessions = liveSessions || []
  const sessionsLoaded = liveSessions !== null

  const loadSessions = useCallback(async () => {
    setSessionsLoading(true); setSessionsError('')
    try { setSessions(sessionsFrom(await api.getSessions())) }
    catch (error) { setSessionsError(friendlyMessage(error)) }
    finally { setSessionsLoading(false) }
  }, [setSessions])

  // Sessions are only fetched once someone actually opens the Devices screen.
  useEffect(() => { if (section === 'devices' && !sessionsLoaded && !sessionsLoading && !sessionsError) loadSessions() }, [section, sessionsLoaded, sessionsLoading, sessionsError, loadSessions])

  const removeSession = async (id) => {
    try { await api.removeSession(id); toast.success(t('profilex.signOutDevice')); await loadSessions() }
    catch (error) { toast.error(friendlyMessage(error)) }
  }
  const confirmLogout = async () => {
    setLogoutBusy(true)
    try { await logout(); navigate('/') } finally { setLogoutBusy(false) }
  }
  const deleteAccount = async () => {
    setDeleteBusy(true); setDeleteError('')
    try { await api.deleteMe(); await logout(); navigate('/') }
    catch (error) { setDeleteError(friendlyMessage(error)) }
    finally { setDeleteBusy(false) }
  }

  const username = userUsername(user)
  const verified = isVerifiedUser(user)
  const themeLabel = t(mode === 'light' ? 'profile.themeLight' : mode === 'dark' ? 'profile.themeDark' : 'profile.themeSystem')

  const modals = (
    <>
      <ConfirmModal open={logoutOpen} title={t('profile.logOutConfirmTitle')} description={t('profile.logOutConfirmDesc')} confirmLabel={t('profile.logOut')} busy={logoutBusy} onCancel={() => setLogoutOpen(false)} onConfirm={confirmLogout} />
      <ConfirmModal open={deleteOpen} title={t('profile.deleteConfirmTitle')} description={t('profile.deleteConfirmDesc')} confirmLabel={t('profile.deleteAccount')} confirmWord={t('deleteAccountx.word')} danger busy={deleteBusy} error={deleteError} onCancel={() => setDeleteOpen(false)} onConfirm={deleteAccount} />
    </>
  )

  /* ───────── Sub-screens ───────── */
  if (section && SECTION_TITLES[section]) {
    let body = null
    if (section === 'username') {
      body = (
        <FormPage
          description={t('profile.changeUsernameDesc')}
          button={t('profile.updateUsername')}
          onSubmit={async (form) => {
            const next = form.get('username')?.trim()
            if (!next) throw Error(t('profile.usernameEmpty'))
            // The API only accepts `name` here (no `username`).
            const data = await api.updateMe({ name: next })
            const returned = data?.user || data?.data?.user || data?.data
            setUser((prev) => ({ ...(prev || {}), ...(returned && typeof returned === 'object' && !Array.isArray(returned) ? returned : {}), name: next }))
            return t('profile.usernameUpdated')
          }}
        >
          <Field label={t('profile.newUsername')} name="username" defaultValue={username} hint={t('profilex.usernameHint')} autoCapitalize="none" spellCheck={false} />
        </FormPage>
      )
    } else if (section === 'email') {
      body = (
        <FormPage
          description={t('profile.changeEmailDesc')}
          button={t('profile.updateEmail')}
          onSubmit={async (form) => {
            const next = form.get('email')?.trim()
            if (!next) throw Error(t('profile.emailEmpty'))
            const data = await api.updateMe({ email: next })
            setUser(data?.user || data?.data?.user || data?.data || { ...user, email: next })
            return t('profile.emailUpdated')
          }}
        >
          <Field label={t('profile.newEmail')} name="email" type="email" inputMode="email" autoCapitalize="none" spellCheck={false} dir="ltr" defaultValue={user?.email || ''} />
        </FormPage>
      )
    } else if (section === 'password') {
      body = (
        <FormPage
          description={t('profile.changePasswordSubDesc')}
          button={t('profile.updatePassword')}
          onSubmit={async (form) => {
            if (form.get('newPassword') !== form.get('passwordConfirm')) throw Error(t('profile.passwordMismatch'))
            await api.changePassword({ oldPassword: form.get('oldPassword'), newPassword: form.get('newPassword'), passwordConfirm: form.get('passwordConfirm') })
            return t('profile.passwordChanged')
          }}
        >
          <Field label={t('profile.currentPassword')} name="oldPassword" type="password" autoComplete="current-password" required />
          <Field label={t('profile.newPassword')} name="newPassword" type="password" autoComplete="new-password" minLength="6" hint={t('register.passwordHint')} required />
          <Field label={t('profile.confirmNewPassword')} name="passwordConfirm" type="password" autoComplete="new-password" minLength="6" required />
        </FormPage>
      )
    } else if (section === 'appearance') {
      body = (
        <div className="space-y-6">
          <ThemeChoice />
          <div className="list-group p-4"><CustomThemeSelector /></div>
        </div>
      )
    } else if (section === 'devices') {
      body = <DevicesPage sessions={sessions} loading={sessionsLoading} error={sessionsError} onReload={loadSessions} onRemove={removeSession} />
    } else if (section === 'info') {
      const joined = user?.createdAt ? new Date(user.createdAt).toLocaleDateString(language === 'fa' ? 'fa-IR' : 'en-US', { dateStyle: 'long' }) : '—'
      body = (
        <ListGroup>
          <ListRow label={t('profile.username')} value={username || t('profilex.notSet')} />
          <ListRow label={t('profile.email')} value={user?.email || t('profilex.notSet')} />
          <ListRow label={t('profile.emailVerified')} value={verified ? t('common.yes') : t('common.no')} />
          <ListRow label={t('profile.memberSinceLabel')} value={joined} />
          {(isAdmin(user) || accountStatus(user) !== 'active') && <ListRow label={t('profile.status')} value={accountStatus(user)} />}
          <ListRow label={t('profilex.accountId')} value={user?._id || user?.id || '—'} />
        </ListGroup>
      )
    }
    return (
      <div>
        <div className="mb-4 flex items-center gap-1">
          <button type="button" onClick={onCloseSection} className="-ms-2 inline-flex min-h-11 items-center gap-0.5 rounded-full px-2 text-[var(--color-emerald)] transition hover:bg-white/5">
            <ChevronLeft className="h-5 w-5 rtl:-scale-x-100" aria-hidden="true" />
            <span className="text-[0.9375rem] font-medium">{t('profilex.settingsBack')}</span>
          </button>
        </div>
        <h2 className="large-title mb-4">{t(SECTION_TITLES[section])}</h2>
        {body}
        {modals}
      </div>
    )
  }

  /* ───────── Main settings list ───────── */
  return (
    <div className="space-y-6">
      <ListGroup title={t('profilex.groupAccount')}>
        <ListRow icon={User} tint="blue" label={t('profile.editUsername')} value={username ? `@${username}` : t('profilex.notSet')} onClick={() => onOpenSection('username')} />
        <ListRow icon={Mail} tint="teal" label={t('profile.changeEmail')} description={user?.email} badge={!verified && user?.email ? t('profilex.notVerified') : null} onClick={() => onOpenSection('email')} />
        <ListRow icon={KeyRound} tint="gray" label={t('profile.changePassword')} onClick={() => onOpenSection('password')} />
      </ListGroup>

      <ListGroup title={t('profilex.groupAppearance')}>
        <ListRow icon={Palette} tint="purple" label={t('profilex.themeAndColours')} value={themeLabel} onClick={() => onOpenSection('appearance')} />
      </ListGroup>

      <ListGroup title={t('profilex.groupSecurity')}>
        <ListRow
          icon={Smartphone}
          tint="green"
          label={t('profilex.devices')}
          value={sessionsLoaded ? t('profilex.devicesCount', { count: sessions.length }) : ''}
          onClick={() => onOpenSection('devices')}
        />
      </ListGroup>

      <ListGroup title={t('profilex.groupAbout')}>
        <ListRow icon={Info} tint="gray" label={t('profile.accountInformation')} onClick={() => onOpenSection('info')} />
      </ListGroup>

      {isAdmin(user) && (
        <ListGroup title={t('profilex.groupAdmin')}>
          <ListRow icon={Shield} tint="orange" label={t('profile.adminPanel')} to="/admin" />
        </ListGroup>
      )}

      <ListGroup>
        <ListRow icon={LogOut} tint="gray" label={t('profilex.signOut')} onClick={() => setLogoutOpen(true)} chevron={false} />
      </ListGroup>

      <ListGroup footer={t('profilex.deleteFooter')}>
        <ListRow icon={Trash2} danger label={t('profile.deleteAccount')} onClick={() => { setDeleteError(''); setDeleteOpen(true) }} chevron={false} />
      </ListGroup>

      {modals}
    </div>
  )
}
