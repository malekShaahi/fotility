import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, Database, Eye, Palette as Palette2, Pencil, RefreshCw, Search, Shield, Users } from 'lucide-react'
import { api } from '@/services/api'
import { useLanguage } from '@/context/LanguageContext'
import { useToast } from '@/context/ToastContext'
import { friendlyMessage } from '@/utils/friendlyError'
import useAdminSocket from '@/hooks/useAdminSocket'
import { Field, Notice, Submit } from '@/components/auth/AuthLayout'
import Section from '@/components/ui/Section'
import BackButton from '@/components/ui/BackButton'
import StickyTabs from '@/components/ui/StickyTabs'
import { ListGroup, ListRow } from '@/components/profile/ListGroup'
import ThemeManagement from '@/components/admin/ThemeManagement'

const usersFrom = (response) => {
  const raw = response?.user || response?.users || response?.data?.user || response?.data?.users || (Array.isArray(response?.data) ? response.data : Array.isArray(response) ? response : [])
  return Array.isArray(raw) ? raw : (raw && typeof raw === 'object' ? [raw] : [])
}
const paginationFrom = (response) => response?.pagination || response?.meta || response?.data?.pagination || response?.data?.meta || null
const isUserBanned = (user) => user?.status === 'banned'
const accountStatus = (user) => ['active', 'banned', 'deleted'].includes(user?.status) ? user.status : 'active'
const userFrom = (response) => response?.user || response?.data?.user || response?.data || response
const STATUSES = ['active', 'banned', 'deleted']
/** Accepts a status string ("active" | "banned" | "deleted") or a boolean ban flag (true = banned). */
const toStatus = (value) => (typeof value === 'boolean' ? (value ? 'banned' : 'active') : STATUSES.includes(value) ? value : undefined)
/** Applies a live `update_user_by_admin` payload ({ name, banStatus, role, email }) to a user row. */
const applyLiveUpdate = (user, data) => ({
  ...user,
  ...(data.name !== undefined && { name: data.name }),
  ...(data.email !== undefined && { email: data.email }),
  ...(data.role !== undefined && { role: data.role }),
  ...(toStatus(data.banStatus) && { status: toStatus(data.banStatus) }),
})
const sessionSummary = (session) => [session?.device?.model, session?.browser?.name, session?.os?.name].filter(Boolean).join(' · ')

function EditUserModal({ user, busy, onCancel, onSave }) {
  const { t } = useLanguage()
  const [name, setName] = useState(user?.name || '')
  const [email, setEmail] = useState(user?.email || '')
  const [role, setRole] = useState(['admin', 'premium', 'user'].includes(String(user?.role || '').toLowerCase()) ? String(user.role).toLowerCase() : 'user')

  useEffect(() => {
    setName(user?.name || ''); setEmail(user?.email || '')
    setRole(['admin', 'premium', 'user'].includes(String(user?.role || '').toLowerCase()) ? String(user.role).toLowerCase() : 'user')
  }, [user])
  useEffect(() => {
    const closeOnEscape = (event) => { if (event.key === 'Escape' && !busy) onCancel() }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [busy, onCancel])

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/60 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onCancel() }}>
      <div role="dialog" aria-modal="true" aria-labelledby="edit-user-title" className="list-group w-full max-w-md p-5 shadow-2xl sm:p-6">
        <h2 id="edit-user-title" className="font-display text-xl font-semibold">{t('adminx.editUser')}</h2>
        <p className="mt-1 text-sm text-[var(--color-muted)]">{t('adminx.editUserDesc')}</p>
        <form className="mt-2" onSubmit={(event) => { event.preventDefault(); onSave({ name: name.trim(), email: email.trim(), role }) }}>
          <Field label={t('adminx.name')} value={name} onChange={(e) => setName(e.target.value)} required />
          <Field label={t('adminx.email')} type="email" value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" required />
          <label className="mt-4 block text-sm">
            <span className="font-medium text-[var(--color-white)]">{t('adminx.role')}</span>
            <select value={role} onChange={(e) => setRole(e.target.value)} className="admin-input mt-1.5">
              <option value="admin">{t('adminx.roleAdmin')}</option>
              <option value="premium">{t('adminx.rolePremium')}</option>
              <option value="user">{t('adminx.roleUser')}</option>
            </select>
            <span className="mt-1.5 block text-xs text-[var(--color-muted)]">{t('adminx.roleHint')}</span>
          </label>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" onClick={onCancel} disabled={busy} className="admin-btn">{t('dialog.cancel')}</button>
            <Submit disabled={busy}>{busy ? t('common.saving') : t('profile.saveChanges')}</Submit>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  )
}

function UserRow({ user, busy, onToggleBan, onEdit }) {
  const { t } = useLanguage()
  const id = user?._id || user?.id
  const status = accountStatus(user)
  const sessions = Array.isArray(user?.sessions) ? user.sessions : []
  const statusColor = status === 'banned' ? 'var(--color-amber)' : status === 'deleted' ? 'var(--color-red)' : 'var(--color-emerald)'
  return (
    <div className="list-row flex-col items-stretch gap-2 sm:flex-row sm:items-center !py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate text-[0.9375rem] font-semibold">{user?.name || user?.username || t('adminx.unnamedUser')}</p>
        <p className="truncate text-[0.8125rem] text-[var(--color-muted)]">
          {user?.email || t('adminx.noEmail')} · <span className="capitalize">{user?.role || 'user'}</span> ·{' '}
          <span className="capitalize" style={{ color: statusColor }}>{status}</span>
        </p>
        {sessions.length > 0 && (
          <p className="mt-0.5 truncate text-xs text-[var(--color-muted-dim)]">
            {sessions.length === 1 ? t('adminx.sessionsCount', { count: 1 }) : t('adminx.sessionsCountPlural', { count: sessions.length })} · {sessionSummary(sessions[0])}
          </p>
        )}
      </div>
      {id && (
        <div className="flex shrink-0 gap-2">
          {status !== 'deleted' && (
            <button type="button" disabled={busy === `ban-${id}`} onClick={() => onToggleBan(user)} className={`admin-action ${isUserBanned(user) ? 'text-[var(--color-emerald)]' : 'text-[var(--color-amber)]'}`}>
              {busy === `ban-${id}` ? <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : null}
              {isUserBanned(user) ? t('adminx.unban') : t('adminx.ban')}
            </button>
          )}
          <button type="button" onClick={() => onEdit(user)} className="admin-action gap-1 text-[var(--color-emerald)]">
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />{t('common.edit')}
          </button>
        </div>
      )}
    </div>
  )
}

export default function Admin() {
  const { t } = useLanguage()
  const toast = useToast()
  const [tab, setTab] = useState('overview')
  const [users, setUsers] = useState([])
  const [error, setError] = useState('')
  const [leagueId, setLeagueId] = useState('')
  const [busy, setBusy] = useState('')
  const [editingUser, setEditingUser] = useState(null)
  const [searchName, setSearchName] = useState('')
  const [searchId, setSearchId] = useState('')
  const [userPage, setUserPage] = useState(1)
  const [userMeta, setUserMeta] = useState(null)
  const [searchMode, setSearchMode] = useState(false)
  const [themeCount, setThemeCount] = useState(null)
  const [visitorCount, setVisitorCount] = useState(null)

  useEffect(() => {
    api.getThemes().then((res) => setThemeCount((res?.themes || res?.data?.themes || []).length)).catch(() => {})
  }, [])

  // Unique-visitor count — admin-only endpoint; this page is itself admin-only.
  useEffect(() => {
    api.getVisitorCount().then((res) => {
      const count = Number(res?.visitorCount ?? res?.data?.visitorCount)
      if (Number.isFinite(count)) setVisitorCount(count)
    }).catch(() => {})
  }, [])

  // Realtime: `update_user_by_admin` on the `/admin` socket namespace. The payload
  // carries no id, so the row is matched by id when present, otherwise by email.
  const onUserUpdatedLive = useCallback((data) => {
    if (!data || typeof data !== 'object') return
    const liveId = data.id ?? data._id ?? data.userId
    const liveEmail = String(data.email || '').trim().toLowerCase()
    setUsers((current) => current.map((user) => {
      const matches = liveId != null
        ? (user?._id || user?.id) === liveId
        : !!liveEmail && String(user?.email || '').trim().toLowerCase() === liveEmail
      return matches ? applyLiveUpdate(user, data) : user
    }))
  }, [])

  // Realtime: `ban_status` -> { banStatus: boolean, userStatus: 'active' | 'banned' | 'deleted' }.
  // The payload has no user identifier, so it applies to the row whose ban toggle
  // this admin just triggered (banTargetRef), unless an id/email is included.
  const banTargetRef = useRef(null)
  const onBanStatusLive = useCallback((data) => {
    if (!data || typeof data !== 'object') return
    const status = toStatus(data.userStatus) ?? toStatus(data.banStatus)
    if (!status) return
    const liveId = data.id ?? data._id ?? data.userId ?? banTargetRef.current
    const liveEmail = String(data.email || '').trim().toLowerCase()
    if (liveId == null && !liveEmail) return
    setUsers((current) => current.map((user) => {
      const matches = liveId != null
        ? (user?._id || user?.id) === liveId
        : String(user?.email || '').trim().toLowerCase() === liveEmail
      return matches ? { ...user, status } : user
    }))
  }, [])
  useAdminSocket({ onUserUpdated: onUserUpdatedLive, onBanStatus: onBanStatusLive })

  const call = async (key, action, success) => {
    setError(''); setBusy(key)
    try { const data = await action(); if (success) toast.success(success); return data }
    catch (err) { setError(friendlyMessage(err)) }
    finally { setBusy('') }
  }

  const loadUsers = useCallback(async (page = 1) => {
    setUserPage(page); setSearchMode(false)
    const response = await api.getUsers({ page, limit: 10 })
    setUsers(usersFrom(response)); setUserMeta(paginationFrom(response))
    return response
  }, [])

  const load = () => call('users', () => loadUsers(1), t('adminx.usersLoaded'))
  const searchUsers = () => {
    const name = searchName.trim(); const id = searchId.trim()
    if (!name && !id) return
    call('lookup', async () => {
      const payload = {}; if (name) payload.name = name; if (id) payload.id = id
      const response = await api.searchUsers(payload)
      setSearchMode(true); setUserMeta(null); setUsers(usersFrom(response))
      return response
    }, t('adminx.searchComplete'))
  }

  const hasPrev = userMeta ? (userMeta.hasPrevPage ?? userPage > 1) : userPage > 1
  const hasNext = userMeta ? (userMeta.hasNextPage ?? (userMeta.page < (userMeta.totalPages || Infinity))) : users.length >= 10

  const toggleBan = (user) => {
    const id = user?._id || user?.id
    if (!id) return
    const wasBanned = isUserBanned(user)
    const previousStatus = accountStatus(user)
    const setStatus = (status) => setUsers((current) => current.map((entry) => ((entry?._id || entry?.id) === id ? { ...entry, status } : entry)))
    banTargetRef.current = id
    // Optimistic: flip right away. The `ban_status` socket event confirms it.
    // The HTTP response body is deliberately NOT merged into the row: it is
    // usually `{ status: 'success', ... }` (which would overwrite the user's
    // `status`) or a stale copy of the user, and it can arrive after the event.
    setStatus(wasBanned ? 'active' : 'banned')
    call(`ban-${id}`, async () => {
      try {
        return await api.setUserBan(id)
      } catch (error) {
        setStatus(previousStatus)
        throw error
      }
    }, wasBanned ? t('adminx.userUnbanned') : t('adminx.userBanned'))
  }
  const saveUser = (payload) => {
    const id = editingUser?._id || editingUser?.id
    if (!id) return
    call(`edit-${id}`, async () => {
      const response = await api.updateUser(id, payload)
      const updatedUser = userFrom(response)
      // Only take real user fields from the response (never its `status`, which is
      // often the request status, e.g. 'success'), and let what the admin just
      // saved win over a stale response.
      const { status: _ignored, ...responseFields } = updatedUser && typeof updatedUser === 'object' && !Array.isArray(updatedUser) ? updatedUser : {}
      setUsers((current) => current.map((user) => (user?._id || user?.id) === id ? { ...user, ...responseFields, ...payload } : user))
      setEditingUser(null)
      return response
    }, t('adminx.userUpdated'))
  }

  const tabs = [
    { key: 'overview', label: t('adminx.tabOverview') },
    { key: 'users', label: t('adminx.tabUsers') },
    { key: 'sync', label: t('adminx.tabSync') },
    { key: 'themes', label: t('adminx.tabThemes') },
  ]

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <BackButton fallback="/profile" />

      <div className="flex items-center gap-3 px-1">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl" style={{ background: 'var(--color-electric)' }}>
          <Shield className="h-6 w-6 text-[#ffffff]" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[.14em] text-[var(--color-emerald)]">{t('adminx.restrictedArea')}</p>
          <h1 className="large-title !mb-0">{t('profile.adminPanel')}</h1>
        </div>
      </div>

      <Notice error={error} />

      <StickyTabs items={tabs} value={tab} onChange={setTab} layoutId="admin-tabs" ariaLabel={t('profile.adminPanel')} scrollable />

      {tab === 'overview' && (
        <div className="space-y-5">
          <ListGroup>
            <ListRow icon={Eye} tint="green" label={t('adminx.statVisitors')} value={visitorCount !== null ? visitorCount.toLocaleString() : '—'} chevron={false} />
            <ListRow icon={Users} tint="blue" label={t('adminx.statUsers')} value={users.length || '—'} chevron={false} />
            <ListRow icon={Palette2} tint="purple" label={t('adminx.statThemes')} value={themeCount ?? '—'} chevron={false} />
          </ListGroup>
          <ListGroup title={t('adminx.quickActions')}>
            <ListRow icon={Users} tint="blue" label={t('adminx.goToUsers')} onClick={() => setTab('users')} />
            <ListRow icon={Database} tint="orange" label={t('adminx.runSync')} onClick={() => setTab('sync')} />
            <ListRow icon={Palette2} tint="purple" label={t('adminx.goToThemes')} onClick={() => setTab('themes')} />
          </ListGroup>
        </div>
      )}

      {tab === 'users' && (
        <div className="space-y-5">
          <Section
            title={t('adminx.userDirectory')}
            action={<button type="button" onClick={load} disabled={!!busy} className="admin-action gap-1.5 text-[var(--color-emerald)]">
              {busy === 'users' ? <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : null}{t('adminx.loadUsers')}
            </button>}
          >
            <p className="mb-3 text-xs text-[var(--color-muted)]">{t('adminx.userDirectoryDesc')}</p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input value={searchName} onChange={(e) => setSearchName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && (searchName.trim() || searchId.trim())) { e.preventDefault(); searchUsers() } }} placeholder={t('adminx.searchByName')} className="admin-input flex-1" autoCapitalize="none" />
              <input value={searchId} onChange={(e) => setSearchId(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && (searchName.trim() || searchId.trim())) { e.preventDefault(); searchUsers() } }} placeholder={t('adminx.searchById')} className="admin-input flex-1" autoCapitalize="none" />
              <button type="button" onClick={searchUsers} disabled={!!busy || (!searchName.trim() && !searchId.trim())} className="admin-btn admin-btn-solid shrink-0">
                {busy === 'lookup' ? <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Search className="h-4 w-4" aria-hidden="true" />}
                {t('adminx.search')}
              </button>
            </div>
            <p className="mt-2 text-xs text-[var(--color-muted-dim)]">{t('adminx.searchHint')}</p>
          </Section>

          {users.length > 0 ? (
            <ListGroup>
              {users.map((user, index) => <UserRow key={user?._id || user?.id || index} user={user} busy={busy} onToggleBan={toggleBan} onEdit={setEditingUser} />)}
            </ListGroup>
          ) : (
            <div className="list-group px-4 py-12 text-center">
              <Search className="mx-auto mb-2 h-6 w-6 text-[var(--color-muted-dim)]" aria-hidden="true" />
              <p className="text-sm text-[var(--color-muted)]">{t('adminx.emptyUsers')}</p>
            </div>
          )}

          {!searchMode && users.length > 0 && (
            <div className="flex items-center justify-between px-1">
              <button type="button" onClick={() => loadUsers(userPage - 1)} disabled={!hasPrev || !!busy} className="admin-btn disabled:opacity-40">
                <ChevronLeft className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" /> {t('adminx.previous')}
              </button>
              <span className="text-xs text-[var(--color-muted-dim)]">
                {userMeta?.totalPages ? t('adminx.pageOf', { page: userMeta?.page ?? userPage, total: userMeta.totalPages }) : t('adminx.pageN', { page: userMeta?.page ?? userPage })}
              </span>
              <button type="button" onClick={() => loadUsers(userPage + 1)} disabled={!hasNext || !!busy} className="admin-btn disabled:opacity-40">
                {t('adminx.next')} <ChevronRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}

      {tab === 'sync' && (
        <Section title={t('adminx.dataSync')}>
          <p className="mb-4 text-xs text-[var(--color-muted)]">{t('adminx.dataSyncDesc')}</p>
          <div className="space-y-2.5">
            <button type="button" disabled={!!busy} onClick={() => call('leagues', api.syncLeagues, t('adminx.syncLeaguesStarted'))} className="admin-btn w-full justify-between">
              {t('adminx.syncLeagues')} {busy === 'leagues' && <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />}
            </button>
            <button type="button" disabled={!!busy} onClick={() => call('details', api.syncLeagueDetails, t('adminx.syncDetailsStarted'))} className="admin-btn w-full justify-between">
              {t('adminx.syncAllDetails')} {busy === 'details' && <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />}
            </button>
            <button type="button" disabled={!!busy} onClick={() => call('matches', api.syncMatchDetails, t('adminx.syncMatchesStarted'))} className="admin-btn w-full justify-between">
              {t('adminx.syncMatches')} {busy === 'matches' && <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />}
            </button>
            <div className="flex gap-2 pt-1">
              <input value={leagueId} onChange={(e) => setLeagueId(e.target.value)} placeholder={t('adminx.leagueIdPlaceholder')} className="admin-input flex-1" inputMode="numeric" />
              <button type="button" disabled={!!busy || !leagueId} onClick={() => call('league', () => api.syncLeagueDetail(leagueId), t('adminx.syncLeagueStarted'))} className="admin-btn admin-btn-solid shrink-0">
                {busy === 'league' ? <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" /> : t('adminx.sync')}
              </button>
            </div>
          </div>
        </Section>
      )}

      {tab === 'themes' && <ThemeManagement />}

      {editingUser && <EditUserModal user={editingUser} busy={busy === `edit-${editingUser?._id || editingUser?.id}`} onCancel={() => setEditingUser(null)} onSave={saveUser} />}
    </div>
  )
}
