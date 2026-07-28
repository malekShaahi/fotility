import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FiActivity, FiArrowRight, FiEdit3, FiLogOut, FiMonitor, FiRefreshCw, FiShield, FiTrash2 } from 'react-icons/fi'
import GlassCard from '@/components/ui/GlassCard'
import { useAuth } from '@/context/AuthContext'
import { api } from '@/services/api'
import { Field, Notice, Submit } from '@/components/auth/AuthLayout'
import ConfirmModal from '@/components/ui/ConfirmModal'

const userName = (user) => user?.name || user?.username || user?.email || 'Fan'
const isAdmin = (user) => ['admin', 'administrator'].includes(String(user?.role || '').toLowerCase())
const accountStatus = (user) => ['active', 'banned', 'deleted'].includes(user?.status) ? user.status : 'active'
const sessionsFrom = (response) => response?.userSessions || response?.sessions || response?.data?.userSessions || response?.data?.sessions || (Array.isArray(response?.data) ? response.data : Array.isArray(response) ? response : [])
const sessionDetails = (session) => ({
  browserName: session?.browser?.name || 'Unknown browser',
  browserVersion: session?.browser?.version || 'Unknown version',
  osName: session?.os?.name || 'Unknown OS',
  deviceModel: session?.device?.model || 'Unknown device',
})

function InlineForm({ title, description, children, onSubmit, button = 'Save changes' }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError(''); setSuccess('')
    try { setSuccess((await onSubmit(new FormData(event.currentTarget))) || 'Saved.') } catch (error) { setError(error.message) } finally { setBusy(false) }
  }
  return <GlassCard className="p-5 sm:p-6" tilt={false}><div className="mb-1 flex items-center gap-2"><FiEdit3 className="text-[var(--color-emerald)]"/><h2 className="font-display text-lg font-semibold">{title}</h2></div>{description && <p className="mb-4 text-sm text-[var(--color-muted)]">{description}</p>}<form onSubmit={submit}>{children}<Notice error={error} success={success}/><Submit disabled={busy}>{busy ? 'Saving…' : button}</Submit></form></GlassCard>
}

export default function Profile() {
  const { user, setUser, refresh, logout } = useAuth(); const navigate = useNavigate()
  const [sessions, setSessions] = useState([]), [sessionsError, setSessionsError] = useState(''), [sessionsLoading, setSessionsLoading] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false), [deleteBusy, setDeleteBusy] = useState(false), [deleteError, setDeleteError] = useState('')
  const [logoutOpen, setLogoutOpen] = useState(false), [logoutBusy, setLogoutBusy] = useState(false)
  const loadSessions = useCallback(async () => { setSessionsLoading(true); setSessionsError(''); try { setSessions(sessionsFrom(await api.getSessions())) } catch (error) { setSessionsError(error.message) } finally { setSessionsLoading(false) } }, [])
  useEffect(() => { refresh().catch(() => {}); loadSessions() }, [refresh, loadSessions])
  const removeSession = async (id) => { try { await api.removeSession(id); await loadSessions() } catch (error) { setSessionsError(error.message) } }
  const deleteAccount = async () => { setDeleteBusy(true); setDeleteError(''); try { await api.deleteMe(); await logout(); navigate('/') } catch (error) { setDeleteError(error.message) } finally { setDeleteBusy(false) } }
  const confirmLogout = async () => { setLogoutBusy(true); try { await logout(); navigate('/') } finally { setLogoutBusy(false) } }
  const initials = userName(user).slice(0, 2).toUpperCase()

  return <div className="mx-auto max-w-3xl space-y-4 sm:space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-medium uppercase tracking-[.18em] text-[var(--color-emerald)]">Account centre</p><h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">Your profile</h1><p className="mt-1 text-sm text-[var(--color-muted)]">Manage your account, password and signed-in devices.</p></div>{isAdmin(user) && <Link to="/admin" className="inline-flex items-center gap-2 rounded-xl border border-[rgba(18,226,154,.32)] bg-[rgba(18,226,154,.1)] px-3.5 py-2.5 text-sm font-semibold text-[var(--color-emerald)] transition hover:bg-[rgba(18,226,154,.17)]"><FiShield className="h-4 w-4"/>Admin panel <FiArrowRight className="h-4 w-4"/></Link>}</div>
    <GlassCard className="overflow-hidden p-0" tilt={false}><div className="h-1.5 bg-gradient-to-r from-[var(--color-emerald)] via-[var(--color-cyan)] to-[var(--color-electric)]"/><div className="flex flex-wrap items-center gap-4 p-5 sm:p-6"><div className="grid h-16 w-16 place-items-center rounded-2xl font-display text-xl font-bold text-[#06070A]" style={{ background: 'linear-gradient(135deg,var(--color-emerald),var(--color-cyan))' }}>{initials}</div><div className="min-w-0 flex-1"><h2 className="truncate font-display text-xl font-semibold">{userName(user)}</h2><p className="truncate text-sm text-[var(--color-muted)]">{user?.email || 'No email address available'}</p></div><div className="flex gap-2 text-xs font-semibold capitalize"><span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">{user?.role || 'Member'}</span><span className={`rounded-full border px-3 py-1 ${accountStatus(user) === 'active' ? 'border-[rgba(18,226,154,.25)] bg-[rgba(18,226,154,.1)] text-[var(--color-emerald)]' : accountStatus(user) === 'banned' ? 'border-amber-500/25 bg-amber-500/10 text-amber-300' : 'border-red-500/25 bg-red-500/10 text-red-300'}`}>Status: {accountStatus(user)}</span></div></div></GlassCard>
    <div className="grid gap-4 lg:grid-cols-2"><InlineForm title="Account details" description="Keep your contact information up to date." onSubmit={async (form) => { const data = await api.updateMe({ name: form.get('name'), email: form.get('email') }); setUser(data?.user || data?.data?.user || data?.data || user); return 'Profile updated.' }}><Field label="Name" name="name" defaultValue={user?.name || user?.username || ''}/><Field label="Email" name="email" type="email" defaultValue={user?.email || ''}/></InlineForm><InlineForm title="Change password" description="Use a strong password you do not use elsewhere." button="Update password" onSubmit={async (form) => { if (form.get('newPassword') !== form.get('passwordConfrim')) throw Error('Passwords do not match.'); await api.changePassword({ oldPassword: form.get('oldPassword'), newPassword: form.get('newPassword'), passwordConfrim: form.get('passwordConfrim') }); return 'Password changed.' }}><Field label="Current password" name="oldPassword" type="password" required/><Field label="New password" name="newPassword" type="password" required/><Field label="Confirm new password" name="passwordConfrim" type="password" required/></InlineForm></div>
    <GlassCard className="p-5 sm:p-6" tilt={false}><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[rgba(62,123,250,.13)] text-[var(--color-electric)]"><FiMonitor/></span><div><h2 className="font-display text-lg font-semibold">Active sessions</h2><p className="text-xs text-[var(--color-muted)]">Review devices that can access your account.</p></div></div><button onClick={loadSessions} disabled={sessionsLoading} className="inline-flex items-center gap-1.5 rounded-xl bg-white/5 px-3 py-2 text-sm text-[var(--color-emerald)] transition hover:bg-white/10"><FiRefreshCw className={sessionsLoading ? 'animate-spin' : ''}/>Refresh</button></div>{sessionsError && <Notice error={sessionsError}/>}<div className="mt-4 space-y-2">{sessionsLoading ? <p className="py-4 text-center text-sm text-[var(--color-muted)]">Loading sessions…</p> : sessions.length ? sessions.map((session, index) => { const id = session?._id || session?.id || session?.sessionId; const details = sessionDetails(session); return <div key={id || index} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[.035] p-3.5"><div className="flex min-w-0 items-center gap-3"><FiActivity className="shrink-0 text-[var(--color-emerald)]"/><div className="min-w-0"><p className="truncate text-sm font-medium">{details.deviceModel}</p><p className="truncate text-xs text-[var(--color-muted)]">{details.browserName} {details.browserVersion} · {details.osName}</p><p className="truncate text-xs text-[var(--color-muted)]">{session?.ip || session?.createdAt || 'Active session'}</p></div></div>{id && <button onClick={() => removeSession(id)} className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-300 transition hover:bg-red-500/10">Remove</button>}</div> }) : <p className="rounded-xl border border-dashed border-white/10 py-6 text-center text-sm text-[var(--color-muted)]">No sessions returned.</p>}</div></GlassCard>
    <GlassCard className="flex flex-wrap items-center justify-between gap-4 border border-red-500/15 p-5 sm:p-6" tilt={false}><div><h2 className="font-semibold">Account actions</h2><p className="mt-1 text-sm text-[var(--color-muted)]">Sign out here, or permanently remove your account.</p></div><div className="flex gap-2"><button onClick={() => setLogoutOpen(true)} className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm font-semibold transition-colors hover:bg-white/10"><FiLogOut/>Log out</button><button onClick={() => { setDeleteError(''); setDeleteOpen(true) }} className="inline-flex items-center gap-2 rounded-xl bg-red-500/12 px-3.5 py-2.5 text-sm font-medium text-red-300 hover:bg-red-500/20"><FiTrash2/>Delete</button></div></GlassCard>
    <ConfirmModal open={logoutOpen} title="Log out?" description="You will need to sign in again to access your profile." confirmLabel="Log out" busy={logoutBusy} onCancel={() => setLogoutOpen(false)} onConfirm={confirmLogout}/>
    <ConfirmModal open={deleteOpen} title="Delete your account?" description="This permanently removes your account and cannot be undone." confirmLabel="Delete account" danger busy={deleteBusy} error={deleteError} onCancel={() => setDeleteOpen(false)} onConfirm={deleteAccount}/></div>
}
