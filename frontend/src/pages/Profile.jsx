import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Activity, Pencil, LogOut, Monitor, RefreshCw,
  Shield, Trash2, User, Mail, Lock, Sun, Moon, SlidersHorizontal,
  Info, KeyRound, Check, ChevronRight, Settings, Users, Home,
} from 'lucide-react'
import GlassCard from '@/components/ui/GlassCard'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/context/ThemeContext'
import { api } from '@/services/api'
import { Field, Notice, Submit } from '@/components/auth/AuthLayout'
import ConfirmModal from '@/components/ui/ConfirmModal'
import ProfileAvatar from '@/components/profile/ProfileAvatar'
import GamificationSection from '@/components/profile/GamificationSection'

const userName = (user) => user?.name || user?.username || user?.email || 'Fan'
const userUsername = (user) => user?.username || user?.name || ''
const isAdmin = (user) => ['admin', 'administrator'].includes(String(user?.role || '').toLowerCase())
const accountStatus = (user) => ['active', 'banned', 'deleted'].includes(user?.status) ? user.status : 'active'
const sessionsFrom = (response) => response?.userSessions || response?.sessions || response?.data?.userSessions || response?.data?.sessions || (Array.isArray(response?.data) ? response.data : Array.isArray(response) ? response : [])
const sessionDetails = (session) => ({
  browserName: session?.browser?.name || 'Unknown browser',
  browserVersion: session?.browser?.version || 'Unknown version',
  osName: session?.os?.name || 'Unknown OS',
  deviceModel: session?.device?.model || 'Unknown device',
})

function InlineForm({ title, description, children, onSubmit, button = 'Save changes', icon: Icon = Pencil }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError(''); setSuccess('')
    try { setSuccess((await onSubmit(new FormData(event.currentTarget))) || 'Saved.') } catch (error) { setError(error.message) } finally { setBusy(false) }
  }
  return (
    <GlassCard className="p-5 sm:p-6" tilt={false}>
      <div className="mb-1 flex items-center gap-2">
        {Icon && <Icon className="text-[var(--color-emerald)]" />}
        <h2 className="font-display text-lg font-semibold">{title}</h2>
      </div>
      {description && <p className="mb-4 text-sm text-[var(--color-muted)]">{description}</p>}
      <form onSubmit={submit}>
        {children}
        <Notice error={error} success={success} />
        <Submit disabled={busy}>{busy ? 'Saving…' : button}</Submit>
      </form>
    </GlassCard>
  )
}

function SettingsItem({ icon: Icon, label, description, onClick, right, danger }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-xl border border-white/5 bg-white/[.03] px-3.5 py-3 text-left transition hover:bg-white/[.06] ${danger ? 'hover:border-red-500/20' : ''}`}
    >
      {Icon && (
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${danger ? 'bg-red-500/10 text-red-300' : 'bg-[rgba(18,226,154,.1)] text-[var(--color-emerald)]'}`}>
          <Icon className="h-4 w-4" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className={`text-sm font-medium ${danger ? 'text-red-300' : ''}`}>{label}</p>
        {description && <p className="truncate text-xs text-[var(--color-muted)]">{description}</p>}
      </div>
      {right || <ChevronRight className="h-4 w-4 shrink-0 text-[var(--color-muted-dim)]" />}
    </button>
  )
}

function ThemeSelector() {
  const { mode, setMode } = useTheme()
  const options = [
    { key: 'light', label: 'Light', icon: Sun },
    { key: 'dark', label: 'Dark', icon: Moon },
    { key: 'system', label: 'System', icon: Monitor },
  ]
  return (
    <div className="grid grid-cols-3 gap-2">
      {options.map((opt) => {
        const Icon = opt.icon
        const active = mode === opt.key
        return (
          <button
            key={opt.key}
            onClick={() => setMode(opt.key)}
            className={`flex flex-col items-center gap-1.5 rounded-xl border px-3 py-3 transition ${
              active
                ? 'border-[var(--color-emerald)]/40 bg-[rgba(18,226,154,.12)] text-[var(--color-emerald)]'
                : 'border-white/5 bg-white/[.02] text-[var(--color-muted)] hover:bg-white/[.05]'
            }`}
          >
            <Icon className="h-4 w-4" />
            <span className="text-xs font-medium">{opt.label}</span>
            {active && <Check className="h-3 w-3" />}
          </button>
        )
      })}
    </div>
  )
}

function InfoRow({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-white/[.04] py-2.5 last:border-0">
      <span className="text-xs text-[var(--color-muted)]">{label}</span>
      <span className="truncate text-sm font-medium">{value || '—'}</span>
    </div>
  )
}

/** Compact stat tile used in the hero (mobile & desktop). */
function StatBlock({ label, value }) {
  return (
    <div className="rounded-2xl border border-white/5 bg-white/[.03] px-2 py-3 text-center">
      <p className="font-display text-lg font-bold leading-tight sm:text-xl">{value}</p>
      <p className="mt-0.5 text-[10px] uppercase tracking-wide text-[var(--color-muted)]">{label}</p>
    </div>
  )
}

export default function Profile() {
  const { user, setUser, refresh, logout } = useAuth()
  const navigate = useNavigate()

  const [sessions, setSessions] = useState([])
  const [sessionsError, setSessionsError] = useState('')
  const [sessionsLoading, setSessionsLoading] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [logoutOpen, setLogoutOpen] = useState(false)
  const [logoutBusy, setLogoutBusy] = useState(false)

  // For now, all settings are inline-editable cards on the same page; no
  // sub-route navigation needed since the task asks for a single Settings
  // section on the Profile page.
  const [activeSection, setActiveSection] = useState(null)

  const loadSessions = useCallback(async () => {
    setSessionsLoading(true); setSessionsError('')
    try { setSessions(sessionsFrom(await api.getSessions())) }
    catch (error) { setSessionsError(error.message) }
    finally { setSessionsLoading(false) }
  }, [])

  useEffect(() => { refresh().catch(() => {}); loadSessions() }, [refresh, loadSessions])

  const removeSession = async (id) => {
    try { await api.removeSession(id); await loadSessions() }
    catch (error) { setSessionsError(error.message) }
  }
  const deleteAccount = async () => {
    setDeleteBusy(true); setDeleteError('')
    try { await api.deleteMe(); await logout(); navigate('/') }
    catch (error) { setDeleteError(error.message) }
    finally { setDeleteBusy(false) }
  }
  const confirmLogout = async () => {
    setLogoutBusy(true)
    try { await logout(); navigate('/') }
    finally { setLogoutBusy(false) }
  }

  const status = accountStatus(user)
  const isVerified = !!(user?.isVerified || user?.emailVerified)
  const playersCount = Array.isArray(user?.players) ? user.players.length : 0
  const teamsCount = Array.isArray(user?.teams) ? user.teams.length : 0
  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })
    : '—'

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* ===== HEADER ===== */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-[.18em] text-[var(--color-emerald)]">Account centre</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">Your profile</h1>
          <p className="mt-1 text-sm text-[var(--color-muted)]">Manage your account, settings and signed-in devices.</p>
        </div>
      </div>

      {/* ===== PROFILE HERO =====
          Desktop: cover gradient + overlapping avatar + stats + actions.
          Mobile: Telegram-style single rounded vertical card (avatar in-flow,
          no floating avatar), centered content, stacked actions. */}
      <GlassCard className="overflow-hidden p-0" tilt={false}>
        {/* Cover gradient */}
        <div
          className="relative h-24 sm:h-28 md:h-36"
          style={{
            background:
              'linear-gradient(120deg, rgba(18,226,154,.4), rgba(62,123,250,.28) 45%, rgba(139,92,246,.34))',
          }}
        >
          <div
            aria-hidden
            className="absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                'radial-gradient(circle at 18% 35%, rgba(255,255,255,.28) 0, transparent 42%), radial-gradient(circle at 82% 65%, rgba(255,255,255,.14) 0, transparent 46%)',
            }}
          />
          {isAdmin(user) && (
            <Link
              to="/admin"
              className="absolute right-4 top-4 hidden items-center gap-1.5 rounded-full border border-white/25 bg-black/25 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-black/40 md:inline-flex"
            >
              <Shield className="h-3.5 w-3.5" /> Admin panel
            </Link>
          )}
        </div>

        {/* Body */}
        <div className="px-5 pb-5 pt-4 sm:px-6 sm:pb-6 md:pt-5">
          <div className="flex flex-col items-center text-center md:flex-row md:items-start md:gap-6 md:text-left">
            {/* Avatar: in-flow on mobile, overlaps cover on desktop */}
            <div className="shrink-0 md:-mt-16">
              <ProfileAvatar user={user} size="lg" />
            </div>

            <div className="mt-3 min-w-0 flex-1 md:mt-1">
              <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
                <h2 className="truncate font-display text-xl font-semibold sm:text-2xl">{userName(user)}</h2>
                {isVerified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[rgba(18,226,154,.14)] px-2 py-0.5 text-[10px] font-semibold text-[var(--color-emerald)]">
                    <Check className="h-3 w-3" /> Verified
                  </span>
                )}
              </div>
              <p className="truncate text-sm text-[var(--color-muted)]">{user?.email || 'No email address available'}</p>
              {user?.bio && (
                <p className="mx-auto mt-1.5 max-w-xl text-sm leading-relaxed text-[var(--color-muted)] md:mx-0">
                  {user.bio}
                </p>
              )}
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs font-semibold capitalize md:justify-start">
                <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">{user?.role || 'Member'}</span>
                <span className={`rounded-full border px-3 py-1 ${status === 'active' ? 'border-[rgba(18,226,154,.25)] bg-[rgba(18,226,154,.1)] text-[var(--color-emerald)]' : status === 'banned' ? 'border-amber-500/25 bg-amber-500/10 text-amber-300' : 'border-red-500/25 bg-red-500/10 text-red-300'}`}>
                  Status: {status}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-4 flex w-full flex-row flex-wrap items-center justify-center gap-2 md:mt-0 md:w-auto md:flex-col md:items-stretch">
              {isAdmin(user) && (
                <Link
                  to="/admin"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[rgba(18,226,154,.32)] bg-[rgba(18,226,154,.1)] px-4 py-2.5 text-sm font-semibold text-[var(--color-emerald)] transition hover:bg-[rgba(18,226,154,.17)] md:hidden"
                >
                  <Shield className="h-4 w-4" /> Admin panel
                </Link>
              )}
              <button
                type="button"
                onClick={() => setActiveSection(activeSection === 'profile' ? null : 'profile')}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold transition hover:bg-white/10"
              >
                <Pencil className="h-4 w-4" /> Edit profile
              </button>
              <button
                type="button"
                onClick={() => setLogoutOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-red-300 transition hover:bg-red-500/10"
              >
                <LogOut className="h-4 w-4" /> Log out
              </button>
            </div>
          </div>

          {/* Stats row */}
          <div className="mt-5 grid grid-cols-3 gap-2.5 border-t border-white/5 pt-5 sm:gap-3 md:mt-6">
            <StatBlock label="Players" value={playersCount} />
            <StatBlock label="Teams" value={teamsCount} />
            <StatBlock label="Member since" value={memberSince} />
          </div>
        </div>
      </GlassCard>

      {/* ===== PROGRESS (XP / LEVEL / DAILY MISSIONS) ===== */}
      <GamificationSection />

      {/* ===== FOLLOWED PLAYERS ===== */}
      <GlassCard className="p-5 sm:p-6" tilt={false}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[rgba(18,226,154,.1)] text-[var(--color-emerald)]">
              <Users className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-lg font-semibold">Followed players</h2>
              <p className="text-xs text-[var(--color-muted)]">Players you follow for updates.</p>
            </div>
          </div>
          <button
            onClick={() => refresh().catch(() => {})}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/5 px-3 py-2 text-sm text-[var(--color-emerald)] transition hover:bg-white/10"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
        {Array.isArray(user?.players) && user.players.length > 0 ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {user.players.map((player) => {
              const id = player?.id ?? player?.playerId ?? player?._id
              const pName = player?.name || player?.playerName || `Player ${id}`
              const icon = player?.playerIcon || player?.imageUrl || player?.image
              const teamName = player?.primaryTeam?.name || player?.teamName || ''
              return id ? (
                <Link
                  key={id}
                  to={`/player/${id}`}
                  className="group flex items-center gap-3 rounded-xl border border-white/5 bg-white/[.03] p-3 transition hover:border-[var(--color-emerald)]/30 hover:bg-white/[.06]"
                >
                  <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-white/5">
                    {icon ? (
                      <img
                        src={icon}
                        alt={pName}
                        className="h-full w-full object-cover"
                        onError={(e) => { e.target.style.display = 'none'; e.target.nextElementSibling.style.display = 'flex' }}
                      />
                    ) : null}
                    <User className={icon ? 'hidden h-5 w-5 text-[var(--color-muted)]' : 'h-5 w-5 text-[var(--color-muted)]'} style={icon ? { display: 'none' } : undefined} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium group-hover:text-[var(--color-emerald)] transition-colors">{pName}</p>
                    {teamName && <p className="truncate text-xs text-[var(--color-muted)]">{teamName}</p>}
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[var(--color-muted-dim)] transition-transform group-hover:translate-x-0.5" />
                </Link>
              ) : null
            })}
          </div>
        ) : (
          <div className="mt-4 flex flex-col items-center rounded-xl border border-dashed border-white/10 py-8 text-center">
            <Users className="mb-2 h-8 w-8 text-[var(--color-muted-dim)]" />
            <p className="text-sm text-[var(--color-muted)]">
              You are not following any players yet.{' '}
              <Link className="text-[var(--color-emerald)] hover:underline" to="/search">Find players</Link>
            </p>
          </div>
        )}
      </GlassCard>

      {/* ===== FOLLOWED TEAMS ===== */}
      <GlassCard className="p-5 sm:p-6" tilt={false}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[rgba(62,123,250,.13)] text-[var(--color-electric)]">
              <Home className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-lg font-semibold">Followed teams</h2>
              <p className="text-xs text-[var(--color-muted)]">Teams you follow for updates.</p>
            </div>
          </div>
        </div>
        {Array.isArray(user?.teams) && user.teams.length > 0 ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {user.teams.map((team) => {
              const id = team?.id ?? team?.teamId ?? team?._id
              const tName = team?.name || team?.teamName || `Team ${id}`
              const logo = team?.teamLogo || team?.logo || (id ? `https://images.fotmob.com/image_resources/logo/teamlogo/${id}.png` : '')
              const leagueName = team?.primaryLeagueName || team?.leagueName || ''
              return id ? (
                <Link
                  key={id}
                  to={`/team/${id}`}
                  className="group flex items-center gap-3 rounded-xl border border-white/5 bg-white/[.03] p-3 transition hover:border-[var(--color-electric)]/30 hover:bg-white/[.06]"
                >
                  <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-white/5">
                    {logo ? (
                      <img
                        src={logo}
                        alt={tName}
                        className="h-full w-full object-contain p-1"
                        onError={(e) => { e.target.style.display = 'none'; e.target.nextElementSibling.style.display = 'flex' }}
                      />
                    ) : null}
                    <Home className={logo ? 'hidden h-5 w-5 text-[var(--color-muted)]' : 'h-5 w-5 text-[var(--color-muted)]'} style={logo ? { display: 'none' } : undefined} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium group-hover:text-[var(--color-electric)] transition-colors">{tName}</p>
                    {leagueName && <p className="truncate text-xs text-[var(--color-muted)]">{leagueName}</p>}
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[var(--color-muted-dim)] transition-transform group-hover:translate-x-0.5" />
                </Link>
              ) : null
            })}
          </div>
        ) : (
          <div className="mt-4 flex flex-col items-center rounded-xl border border-dashed border-white/10 py-8 text-center">
            <Home className="mb-2 h-8 w-8 text-[var(--color-muted-dim)]" />
            <p className="text-sm text-[var(--color-muted)]">
              You are not following any teams yet.{' '}
              <Link className="text-[var(--color-electric)] hover:underline" to="/search">Find teams</Link>
            </p>
          </div>
        )}
      </GlassCard>

      {/* ===== SETTINGS ===== */}
      <GlassCard className="p-5 sm:p-6" tilt={false}>
        <div className="mb-4 flex items-center gap-2">
          <Settings className="text-[var(--color-emerald)]" />
          <h2 className="font-display text-lg font-semibold">Settings</h2>
        </div>
        <p className="mb-4 text-sm text-[var(--color-muted)]">Customize your account, appearance and security preferences.</p>

        <div className="space-y-2">
          <SettingsItem
            icon={User}
            label="Edit Profile"
            description="Update your display name and contact email"
            onClick={() => setActiveSection(activeSection === 'profile' ? null : 'profile')}
            right={activeSection === 'profile' ? <Check className="h-4 w-4 text-[var(--color-emerald)]" /> : <ChevronRight className="h-4 w-4 text-[var(--color-muted-dim)]" />}
          />
          <AnimatePresence>
            {activeSection === 'profile' && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="overflow-hidden"
              >
                <InlineForm
                  title="Account details"
                  description="Keep your contact information up to date."
                  onSubmit={async (form) => {
                    const data = await api.updateMe({ name: form.get('name'), email: form.get('email') })
                    setUser(data?.user || data?.data?.user || data?.data || user)
                    return 'Profile updated.'
                  }}
                >
                  <Field label="Name" name="name" defaultValue={user?.name || user?.username || ''} />
                  <Field label="Email" name="email" type="email" defaultValue={user?.email || ''} />
                </InlineForm>
              </motion.div>
            )}
          </AnimatePresence>

          <SettingsItem
            icon={Mail}
            label="Change Username"
            description={userUsername(user) ? `Current: ${userUsername(user)}` : 'Set a unique username'}
            onClick={() => setActiveSection(activeSection === 'username' ? null : 'username')}
            right={activeSection === 'username' ? <Check className="h-4 w-4 text-[var(--color-emerald)]" /> : <ChevronRight className="h-4 w-4 text-[var(--color-muted-dim)]" />}
          />
          <AnimatePresence>
            {activeSection === 'username' && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="overflow-hidden"
              >
                <InlineForm
                  title="Change username"
                  description="Your username is how other fans find you."
                  icon={User}
                  button="Update username"
                  onSubmit={async (form) => {
                    const next = form.get('username')?.trim()
                    if (!next) throw Error('Username cannot be empty.')
                    const data = await api.updateMe({ username: next, name: next })
                    setUser(data?.user || data?.data?.user || data?.data || { ...user, username: next, name: next })
                    return 'Username updated.'
                  }}
                >
                  <Field label="New username" name="username" defaultValue={userUsername(user)} />
                </InlineForm>
              </motion.div>
            )}
          </AnimatePresence>

          <SettingsItem
            icon={Mail}
            label="Change Email"
            description={user?.email ? `Current: ${user.email}` : 'Set your email address'}
            onClick={() => setActiveSection(activeSection === 'email' ? null : 'email')}
            right={activeSection === 'email' ? <Check className="h-4 w-4 text-[var(--color-emerald)]" /> : <ChevronRight className="h-4 w-4 text-[var(--color-muted-dim)]" />}
          />
          <AnimatePresence>
            {activeSection === 'email' && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="overflow-hidden"
              >
                <InlineForm
                  title="Change email"
                  description="We'll send a verification link to your new address."
                  icon={Mail}
                  button="Update email"
                  onSubmit={async (form) => {
                    const next = form.get('email')?.trim()
                    if (!next) throw Error('Email cannot be empty.')
                    const data = await api.updateMe({ email: next })
                    setUser(data?.user || data?.data?.user || data?.data || { ...user, email: next })
                    return 'Email updated.'
                  }}
                >
                  <Field label="New email" name="email" type="email" defaultValue={user?.email || ''} />
                </InlineForm>
              </motion.div>
            )}
          </AnimatePresence>

          <SettingsItem
            icon={Lock}
            label="Change Password"
            description="Use a strong password you don't reuse elsewhere"
            onClick={() => setActiveSection(activeSection === 'password' ? null : 'password')}
            right={activeSection === 'password' ? <Check className="h-4 w-4 text-[var(--color-emerald)]" /> : <ChevronRight className="h-4 w-4 text-[var(--color-muted-dim)]" />}
          />
          <AnimatePresence>
            {activeSection === 'password' && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="overflow-hidden"
              >
                <InlineForm
                  title="Change password"
                  description="Choose a strong, unique password."
                  icon={KeyRound}
                  button="Update password"
                  onSubmit={async (form) => {
                    if (form.get('newPassword') !== form.get('passwordConfrim')) throw Error('Passwords do not match.')
                    await api.changePassword({
                      oldPassword: form.get('oldPassword'),
                      newPassword: form.get('newPassword'),
                      passwordConfrim: form.get('passwordConfrim'),
                    })
                    return 'Password changed.'
                  }}
                >
                  <Field label="Current password" name="oldPassword" type="password" required />
                  <Field label="New password" name="newPassword" type="password" required />
                  <Field label="Confirm new password" name="passwordConfrim" type="password" required />
                </InlineForm>
              </motion.div>
            )}
          </AnimatePresence>

          <SettingsItem
            icon={SlidersHorizontal}
            label="Theme Selection"
            description="Light, Dark or follow your system"
            onClick={() => setActiveSection(activeSection === 'theme' ? null : 'theme')}
            right={activeSection === 'theme' ? <Check className="h-4 w-4 text-[var(--color-emerald)]" /> : <ChevronRight className="h-4 w-4 text-[var(--color-muted-dim)]" />}
          />
          <AnimatePresence>
            {activeSection === 'theme' && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="overflow-hidden"
              >
                <div className="rounded-2xl border border-white/5 bg-white/[.02] p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <SlidersHorizontal className="text-[var(--color-emerald)]" />
                    <h3 className="font-display text-sm font-semibold">Appearance</h3>
                  </div>
                  <p className="mb-3 text-xs text-[var(--color-muted)]">Choose how Fotility looks to you. System will match your OS setting.</p>
                  <ThemeSelector />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <SettingsItem
            icon={Info}
            label="Account Information"
            description="User ID, role, status and verification"
            onClick={() => setActiveSection(activeSection === 'info' ? null : 'info')}
            right={activeSection === 'info' ? <Check className="h-4 w-4 text-[var(--color-emerald)]" /> : <ChevronRight className="h-4 w-4 text-[var(--color-muted-dim)]" />}
          />
          <AnimatePresence>
            {activeSection === 'info' && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="overflow-hidden"
              >
                <div className="rounded-2xl border border-white/5 bg-white/[.02] p-4">
                  <div className="mb-2 flex items-center gap-2">
                    <Info className="text-[var(--color-emerald)]" />
                    <h3 className="font-display text-sm font-semibold">Account details</h3>
                  </div>
                  <InfoRow label="User ID" value={user?._id || user?.id || '—'} />
                  <InfoRow label="Username" value={userUsername(user)} />
                  <InfoRow label="Email" value={user?.email} />
                  <InfoRow label="Role" value={user?.role || 'Member'} />
                  <InfoRow label="Status" value={status} />
                  <InfoRow label="Email verified" value={user?.isVerified || user?.emailVerified ? 'Yes' : 'No'} />
                  <InfoRow label="Member since" value={user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </GlassCard>

      {/* ===== ACTIVE SESSIONS ===== */}
      <GlassCard className="p-5 sm:p-6" tilt={false}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[rgba(62,123,250,.13)] text-[var(--color-electric)]">
              <Monitor />
            </span>
            <div>
              <h2 className="font-display text-lg font-semibold">Active sessions</h2>
              <p className="text-xs text-[var(--color-muted)]">Review devices that can access your account.</p>
            </div>
          </div>
          <button onClick={loadSessions} disabled={sessionsLoading} className="inline-flex items-center gap-1.5 rounded-xl bg-white/5 px-3 py-2 text-sm text-[var(--color-emerald)] transition hover:bg-white/10">
            <RefreshCw className={sessionsLoading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>
        {sessionsError && <Notice error={sessionsError} />}
        <div className="mt-4 space-y-2">
          {sessionsLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => <div key={i} className="skeleton h-16 w-full rounded-xl" />)}
            </div>
          ) : sessions.length ? (
            sessions.map((session, index) => {
              const id = session?._id || session?.id || session?.sessionId
              const details = sessionDetails(session)
              return (
                <div key={id || index} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[.035] p-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <Activity className="shrink-0 text-[var(--color-emerald)]" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{details.deviceModel}</p>
                      <p className="truncate text-xs text-[var(--color-muted)]">{details.browserName} {details.browserVersion} · {details.osName}</p>
                      <p className="truncate text-xs text-[var(--color-muted)]">{session?.ip || session?.createdAt || 'Active session'}</p>
                    </div>
                  </div>
                  {id && (
                    <button onClick={() => removeSession(id)} className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-300 transition hover:bg-red-500/10">
                      Remove
                    </button>
                  )}
                </div>
              )
            })
          ) : (
            <p className="rounded-xl border border-dashed border-white/10 py-6 text-center text-sm text-[var(--color-muted)]">
              No sessions returned.
            </p>
          )}
        </div>
      </GlassCard>

      {/* ===== ACCOUNT ACTIONS ===== */}
      <GlassCard className="flex flex-wrap items-center justify-between gap-4 border border-red-500/15 p-5 sm:p-6" tilt={false}>
        <div>
          <h2 className="font-semibold">Account actions</h2>
          <p className="mt-1 text-sm text-[var(--color-muted)]">Sign out here, or permanently remove your account.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setLogoutOpen(true)} className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm font-semibold transition-colors hover:bg-white/10">
            <LogOut /> Log out
          </button>
          <button onClick={() => { setDeleteError(''); setDeleteOpen(true) }} className="inline-flex items-center gap-2 rounded-xl bg-red-500/12 px-3.5 py-2.5 text-sm font-medium text-red-300 hover:bg-red-500/20">
            <Trash2 /> Delete
          </button>
        </div>
      </GlassCard>

      <ConfirmModal open={logoutOpen} title="Log out?" description="You will need to sign in again to access your profile." confirmLabel="Log out" busy={logoutBusy} onCancel={() => setLogoutOpen(false)} onConfirm={confirmLogout} />
      <ConfirmModal open={deleteOpen} title="Delete your account?" description="This permanently removes your account and cannot be undone." confirmLabel="Delete account" danger busy={deleteBusy} error={deleteError} onCancel={() => setDeleteOpen(false)} onConfirm={deleteAccount} />
    </div>
  )
}
