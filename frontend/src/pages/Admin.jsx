import { useEffect, useState, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, Database, Pencil, RefreshCw, Search, Shield, Users, X } from 'lucide-react'
import GlassCard from '@/components/ui/GlassCard'
import { api } from '@/services/api'
import { Notice } from '@/components/auth/AuthLayout'
import ThemeManagement from '@/components/admin/ThemeManagement'

const usersFrom = (response) => {
  const raw = response?.user || response?.users || response?.data?.user || response?.data?.users || (Array.isArray(response?.data) ? response.data : Array.isArray(response) ? response : [])
  return Array.isArray(raw) ? raw : (raw && typeof raw === 'object' ? [raw] : [])
}
const paginationFrom = (response) => response?.pagination || response?.meta || response?.data?.pagination || response?.data?.meta || null
const isUserBanned = (user) => user?.status === 'banned'
const accountStatus = (user) => ['active', 'banned', 'deleted'].includes(user?.status) ? user.status : 'active'
const userFrom = (response) => response?.user || response?.data?.user || response?.data || response
const sessionDetails = (session) => ({
  browserName: session?.browser?.name || 'Unknown browser',
  browserVersion: session?.browser?.version || 'Unknown version',
  osName: session?.os?.name || 'Unknown OS',
  deviceModel: session?.device?.model || 'Unknown device',
})

function EditUserModal({ user, busy, onCancel, onSave }) {
  const [name, setName] = useState(user?.name || '')
  const [email, setEmail] = useState(user?.email || '')
  const [role, setRole] = useState(['admin', 'premium', 'user'].includes(String(user?.role || '').toLowerCase()) ? String(user.role).toLowerCase() : 'user')
  useEffect(() => {
    setName(user?.name || '')
    setEmail(user?.email || '')
    setRole(['admin', 'premium', 'user'].includes(String(user?.role || '').toLowerCase()) ? String(user.role).toLowerCase() : 'user')
  }, [user])
  useEffect(() => {
    const closeOnEscape = (event) => { if (event.key === 'Escape' && !busy) onCancel() }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [busy, onCancel])
  return createPortal(<div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/60 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onCancel() }}>
    <div role="dialog" aria-modal="true" aria-labelledby="edit-user-title" className="w-full max-w-md rounded-2xl border border-white/10 bg-[var(--color-surface,#11131a)] p-5 shadow-2xl sm:p-6">
      <div className="flex items-start justify-between gap-3"><div><h2 id="edit-user-title" className="font-display text-xl font-semibold">Edit user</h2><p className="mt-1 text-sm text-[var(--color-muted)]">Update this account's details.</p></div><button type="button" aria-label="Close edit user dialog" onClick={onCancel} disabled={busy} className="rounded-lg p-1.5 text-[var(--color-muted)] hover:bg-white/10"><X/></button></div>
      <form className="mt-5 space-y-3" onSubmit={(event) => { event.preventDefault(); onSave({ name: name.trim(), email: email.trim(), role }) }}><div><label htmlFor="edit-user-name" className="mb-1 block text-sm font-medium">Name</label><input id="edit-user-name" value={name} onChange={(event) => setName(event.target.value)} className="admin-input w-full" required/></div><div><label htmlFor="edit-user-email" className="mb-1 block text-sm font-medium">Email</label><input id="edit-user-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="admin-input w-full" required/></div><div><label htmlFor="edit-user-role" className="mb-1 block text-sm font-medium">Role</label><select id="edit-user-role" value={role} onChange={(event) => setRole(event.target.value)} className="admin-input w-full"><option value="admin">Admin</option><option value="premium">Premium</option><option value="user">User</option></select><p className="mt-1 text-xs text-[var(--color-muted)]">Choose the account access level.</p></div><div className="flex justify-end gap-2 pt-2"><button type="button" onClick={onCancel} disabled={busy} className="rounded-xl bg-white/7 px-3.5 py-2.5 text-sm font-medium hover:bg-white/10">Cancel</button><button type="submit" disabled={busy} className="rounded-xl bg-[var(--color-primary-a12)] px-3.5 py-2.5 text-sm font-medium text-[var(--color-emerald)] hover:bg-[var(--color-primary-a18)]">{busy ? 'Saving…' : 'Save changes'}</button></div></form>
    </div>
  </div>, document.body)
}

export default function Admin() {
  const [users, setUsers] = useState([]), [message, setMessage] = useState(''), [error, setError] = useState(''), [leagueId, setLeagueId] = useState(''), [busy, setBusy] = useState(''), [editingUser, setEditingUser] = useState(null)
  // Admin search now posts { name, id } — only one is required.
  const [searchName, setSearchName] = useState('')
  const [searchId, setSearchId] = useState('')
  const [userPage, setUserPage] = useState(1)
  const [userMeta, setUserMeta] = useState(null)
  // Track whether the currently displayed list came from a search (no pagination) or from browsing.
  const [searchMode, setSearchMode] = useState(false)

  const call = async (key, action, success) => { setError(''); setMessage(''); setBusy(key); try { const data = await action(); setMessage(success); return data } catch (error) { setError(error.message) } finally { setBusy('') } }

  const loadUsers = useCallback(async (page = 1) => {
    setUserPage(page)
    setSearchMode(false)
    const response = await api.getUsers({ page, limit: 10 })
    setUsers(usersFrom(response))
    setUserMeta(paginationFrom(response))
    return response
  }, [])

  const load = () => call('users', () => loadUsers(1), 'Users loaded.')
  const refreshPage = () => call('users', () => loadUsers(userPage), 'Users refreshed.')

  // POST /users with { name, id } — at least one of the two fields must be filled.
  const searchUsers = () => {
    const name = searchName.trim()
    const id = searchId.trim()
    if (!name && !id) return
    call('lookup', async () => {
      const payload = {}
      if (name) payload.name = name
      if (id) payload.id = id
      const response = await api.searchUsers(payload)
      setSearchMode(true)
      setUserMeta(null)
      setUsers(usersFrom(response))
      return response
    }, 'Search complete.')
  }

  const button = (key, label, action, extra = '', disabled = false) => <button disabled={!!busy || disabled} onClick={action} className={`admin-btn ${extra}`}>{busy === key ? <RefreshCw className="animate-spin"/> : null}{label}</button>

  const hasPrev = userMeta ? (userMeta.hasPrevPage ?? userPage > 1) : userPage > 1
  const hasNext = userMeta ? (userMeta.hasNextPage ?? (userMeta.page < (userMeta.totalPages || Infinity))) : users.length >= 10

  const toggleBan = (user) => {
    const id = user?._id || user?.id
    if (!id) return
    const wasBanned = isUserBanned(user)
    call(`ban-${id}`, async () => {
      const response = await api.setUserBan(id)
      const updated = userFrom(response)
      setUsers((current) => current.map((entry) => {
        if ((entry?._id || entry?.id) !== id) return entry
        if (updated && typeof updated === 'object' && !Array.isArray(updated)) return { ...entry, ...updated }
        return { ...entry, status: wasBanned ? 'active' : 'banned' }
      }))
      return response
    }, wasBanned ? 'User unbanned.' : 'User banned.')
  }
  const saveUser = (payload) => {
    const id = editingUser?._id || editingUser?.id
    if (!id) return
    call(`edit-${id}`, async () => {
      const response = await api.updateUser(id, payload)
      const updatedUser = userFrom(response)
      setUsers((current) => current.map((user) => (user?._id || user?.id) === id ? { ...user, ...payload, ...(updatedUser && typeof updatedUser === 'object' ? updatedUser : {}) } : user))
      setEditingUser(null)
      return response
    }, 'User updated.')
  }
  return <div className="mx-auto max-w-5xl space-y-4 sm:space-y-5"><div><p className="text-xs font-medium uppercase tracking-[.18em] text-[var(--color-emerald)]">Restricted area</p><h1 className="mt-1 flex items-center gap-2 font-display text-3xl font-semibold"><Shield className="text-[var(--color-emerald)]"/>Admin panel</h1><p className="mt-1 text-sm text-[var(--color-muted)]">Manage data synchronization and user access.</p></div><Notice error={error} success={message}/>
    <div className="grid gap-4 lg:grid-cols-5"><GlassCard className="p-5 sm:p-6 lg:col-span-2" tilt={false}><div className="flex items-center gap-2"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--color-secondary-a13)] text-[var(--color-electric)]"><Database/></span><div><h2 className="font-display text-lg font-semibold">Data synchronization</h2><p className="text-xs text-[var(--color-muted)]">Run backend imports on demand.</p></div></div><div className="mt-5 grid gap-2">{button('leagues', 'Sync leagues', () => call('leagues', api.syncLeagues, 'League sync started.'))}{button('details', 'Sync all league details', () => call('details', api.syncLeagueDetails, 'League-detail sync started.'))}{button('matches', 'Sync match details', () => call('matches', api.syncMatchDetails, 'Match-detail sync started.'))}<div className="mt-2 flex gap-2"><input value={leagueId} onChange={(event) => setLeagueId(event.target.value)} placeholder="League ID" className="admin-input flex-1"/>{button('league', 'Sync', () => call('league', () => api.syncLeagueDetail(leagueId), 'League detail sync started.'), 'shrink-0', !leagueId)}</div></div></GlassCard>
      <GlassCard className="p-5 sm:p-6 lg:col-span-3" tilt={false}><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--color-primary-a12)] text-[var(--color-emerald)]"><Users/></span><div><h2 className="font-display text-lg font-semibold">User directory</h2><p className="text-xs text-[var(--color-muted)]">Search an account or browse users.</p></div></div>{button('users', 'Load users', load)}</div><div className="mt-5 space-y-2"><div className="flex flex-col gap-2 sm:flex-row"><input value={searchName} onChange={(event) => setSearchName(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && (searchName.trim() || searchId.trim())) { event.preventDefault(); searchUsers() } }} placeholder="Search by name (e.g. wow)" className="admin-input max-w-none flex-1"/><input value={searchId} onChange={(event) => setSearchId(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && (searchName.trim() || searchId.trim())) { event.preventDefault(); searchUsers() } }} placeholder="or by user ID" className="admin-input max-w-none flex-1"/>{button('lookup', 'Search', searchUsers, 'shrink-0', !searchName.trim() && !searchId.trim())}</div><p className="text-xs text-[var(--color-muted)]">Fill in either name or ID — only one field is required.</p></div><div className="mt-4 space-y-2">{users.length ? users.map((user, index) => { const id = user?._id || user?.id; const activeSessions = Array.isArray(user?.sessions) ? user.sessions : []; return <div key={id || index} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[.035] p-3.5"><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{user?.name || user?.username || 'Unnamed user'}</p><p className="truncate text-xs text-[var(--color-muted)]">{user?.email || 'No email address'} · <span className="capitalize">{user?.role || 'user'}</span> · <span className={`capitalize ${accountStatus(user) === 'banned' ? 'text-amber-300' : accountStatus(user) === 'deleted' ? 'text-red-300' : 'text-[var(--color-emerald)]'}`}>{accountStatus(user)}</span></p>{activeSessions.length > 0 && <div className="mt-1 text-xs text-[var(--color-muted)]">{activeSessions.map((session, sessionIndex) => { const details = sessionDetails(session); return <p key={session?._id || session?.id || sessionIndex} className="truncate">{details.deviceModel} · {details.browserName} {details.browserVersion} · {details.osName}</p> })}</div>}</div>{id && <div className="flex gap-2">{accountStatus(user) !== 'deleted' && <button onClick={() => toggleBan(user)} className={`admin-action ${isUserBanned(user) ? 'text-[var(--color-emerald)]' : 'text-amber-300'}`}>{busy === `ban-${id}` ? <RefreshCw className="animate-spin"/> : null}{isUserBanned(user) ? 'Unban' : 'Ban'}</button>}<button onClick={() => setEditingUser(user)} className="admin-action text-[var(--color-emerald)]"><Pencil/>Edit</button></div>}</div> }) : <div className="rounded-xl border border-dashed border-white/10 py-10 text-center"><Search className="mx-auto mb-2 text-xl text-[var(--color-muted-dim)]"/><p className="text-sm text-[var(--color-muted)]">Load users or search by name or user ID.</p></div>}</div>
        {/* Pagination Controls — hidden when results came from a name/ID search */}
        {!searchMode && users.length > 0 && (userMeta || users.length >= 1) && (
          <div className="mt-4 flex items-center justify-between">
            <button
              onClick={() => loadUsers(userPage - 1)}
              disabled={!hasPrev || !!busy}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[.04] px-3 py-2 text-sm font-medium transition disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white/[.08]"
            >
              <ChevronLeft className="w-4 h-4 rtl:-scale-x-100" /> Previous
            </button>
            <span className="text-xs text-[var(--color-muted-dim)]">
              Page {userMeta?.page ?? userPage}{userMeta?.totalPages ? ` / ${userMeta.totalPages}` : ''}
            </span>
            <button
              onClick={() => loadUsers(userPage + 1)}
              disabled={!hasNext || !!busy}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[.04] px-3 py-2 text-sm font-medium transition disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white/[.08]"
            >
              Next <ChevronRight className="w-4 h-4 rtl:-scale-x-100" />
            </button>
          </div>
        )}
      </GlassCard></div>
    {/* ===== THEME MANAGEMENT ===== */}
    <ThemeManagement />
    {editingUser && <EditUserModal user={editingUser} busy={busy === `edit-${editingUser?._id || editingUser?.id}`} onCancel={() => setEditingUser(null)} onSave={saveUser}/>}</div>
}