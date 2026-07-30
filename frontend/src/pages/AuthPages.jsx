import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { api, responseMessage } from '@/services/api'
import AuthLayout, { Field, Submit, Notice } from '@/components/auth/AuthLayout'

function useSubmit(action) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const submit = async (event) => {
    event.preventDefault()
    setBusy(true); setError(''); setSuccess('')
    try { setSuccess((await action(new FormData(event.currentTarget))) || 'Done.') }
    catch (reason) { setError(reason?.message || 'Something went wrong. Please try again.') }
    finally { setBusy(false) }
  }
  return { busy, error, success, submit, setError, setSuccess }
}

const isEmail = (value) => /^\S+@\S+\.\S+$/.test(String(value || '').trim())
const isUnverifiedError = (reason) => {
  const message = [reason?.message, reason?.data?.message, reason?.data?.error?.message]
    .filter(Boolean).join(' ').toLowerCase()
  return /(?:email|account|user).{0,45}(?:not|un)verified|(?:not|un)verified.{0,45}(?:email|account|user)|verify your email/.test(message)
}

export function Login() {
  const { login, loggedIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [unverified, setUnverified] = useState('')
  const [resending, setResending] = useState(false)
  const [resendError, setResendError] = useState('')
  const { busy, error, submit, setError } = useSubmit(async (form) => {
    const identifier = String(form.get('identifier') || '').trim()
    setUnverified(''); setResendError('')
    try {
      await login({ identifier, password: form.get('password') })
      navigate(location.state?.from?.pathname || '/profile')
    } catch (reason) {
      if (isUnverifiedError(reason)) setUnverified(identifier)
      throw reason
    }
  })
  const resend = async () => {
    if (!isEmail(unverified)) {
      navigate('/resend-email')
      return
    }
    setResending(true); setResendError(''); setError('')
    try {
      const data = await api.resendEmail(unverified)
      navigate(`/resend-email?email=${encodeURIComponent(unverified)}`, {
        state: { sentMessage: responseMessage(data, 'Verification email sent. Check your inbox and open the link to finish signing in.') },
      })
    } catch (reason) { setResendError(reason?.message || 'Could not send a verification email. Please try again.') }
    finally { setResending(false) }
  }

  if (loggedIn) return <Navigate to="/profile" replace />
  return <AuthLayout title="Welcome back" subtitle="Sign in to manage your football account.">
    <form onSubmit={submit}>
      <Field label="Email or username" name="identifier" autoComplete="username" required />
      <Field label="Password" name="password" type="password" autoComplete="current-password" required />
      <Notice error={error} />
      {unverified && <div className="mt-4 rounded-xl border border-amber-300/20 bg-amber-300/10 p-3 text-sm text-amber-100" role="status">
        <p>Your email has not been verified yet. Verify it to sign in.</p>
        <button type="button" onClick={resend} disabled={busy || resending} className="mt-2 font-semibold text-[var(--color-emerald)] underline underline-offset-4">
          {resending ? 'Sending verification email…' : isEmail(unverified) ? 'Resend verification email' : 'Enter your email to resend'}
        </button>
        {resendError && <p className="mt-2 text-red-300">{resendError}</p>}
      </div>}
      <Submit disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</Submit>
    </form>
    <div className="mt-4 flex justify-between text-sm text-[var(--color-muted)]"><Link to="/forgot-password">Forgot password?</Link><Link to="/register" className="text-[var(--color-emerald)]">Create account</Link></div>
  </AuthLayout>
}

export function Register() {
  const { register, loggedIn } = useAuth()
  const [email, setEmail] = useState('')
  const { busy, error, success, submit } = useSubmit(async (form) => {
    const password = String(form.get('password') || '')
    const confirmation = String(form.get('passwordConfrim') || '')
    const submittedEmail = String(form.get('email') || '').trim()
    if (password !== confirmation) throw Error('Passwords do not match.')
    await register({ username: String(form.get('username') || '').trim(), email: submittedEmail, password, passwordConfrim: confirmation })
    setEmail(submittedEmail)
    return 'Account created. Verify your email before signing in.'
  })
  if (loggedIn) return <Navigate to="/profile" replace />
  if (success) return <AuthLayout title="Check your email" subtitle={`We sent a verification link to ${email}. Verify it to activate your account.`}><Notice success={success} /><div className="mt-5 flex flex-wrap gap-3 text-sm"><Link to={`/resend-email?email=${encodeURIComponent(email)}`} className="rounded-xl bg-[var(--color-emerald)] px-4 py-2.5 font-semibold text-[#06070A]">Resend verification email</Link><Link to="/login" className="rounded-xl border border-white/10 px-4 py-2.5 text-[var(--color-muted)]">Back to sign in</Link></div></AuthLayout>
  return <AuthLayout title="Create account" subtitle="Join Fotility. You’ll verify your email before signing in."><form onSubmit={submit}><Field label="Username" name="username" autoComplete="username" required /><Field label="Email" name="email" type="email" autoComplete="email" required /><Field label="Password" name="password" type="password" autoComplete="new-password" minLength="6" required /><Field label="Confirm password" name="passwordConfrim" type="password" autoComplete="new-password" minLength="6" required /><Notice error={error} /><Submit disabled={busy}>{busy ? 'Creating…' : 'Create account'}</Submit></form><p className="mt-4 text-sm text-[var(--color-muted)]">Already have an account? <Link className="text-[var(--color-emerald)]" to="/login">Sign in</Link></p></AuthLayout>
}

export function ResendEmail() {
  const location = useLocation()
  const initialEmail = useMemo(() => new URLSearchParams(location.search).get('email') || '', [location.search])
  const [email, setEmail] = useState(initialEmail)
  const { busy, error, success, submit, setSuccess } = useSubmit(async (form) => responseMessage(await api.resendEmail(String(form.get('email') || '').trim()), 'Verification email sent. Check your inbox and open the link to activate your account.'))
  useEffect(() => { setEmail(initialEmail) }, [initialEmail])
  useEffect(() => { if (location.state?.sentMessage) setSuccess(location.state.sentMessage) }, [location.state, setSuccess])
  return <AuthLayout title="Resend verification email" subtitle="Enter the address you used to create your account."><form onSubmit={submit}><Field label="Email" name="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /><Notice error={error} success={success} /><Submit disabled={busy}>{busy ? 'Sending…' : 'Resend email'}</Submit></form>{success && <p className="mt-4 text-sm text-[var(--color-muted)]">The link will take you back here to verify your account.</p>}<Link to="/login" className="mt-4 block text-sm text-[var(--color-emerald)]">Back to sign in</Link></AuthLayout>
}

const verificationRequests = new Map()
const verifyOnce = (token) => {
  if (!verificationRequests.has(token)) {
    const request = api.verifyEmail(token).catch((error) => { verificationRequests.delete(token); throw error })
    verificationRequests.set(token, request)
  }
  return verificationRequests.get(token)
}
const verificationIssue = (error) => {
  const message = error?.message || 'Unable to verify this email.'
  const normalized = message.toLowerCase()
  if (/already.{0,30}verif|previously.{0,30}verif/.test(normalized)) return { kind: 'verified', message }
  if (/used/.test(normalized)) return { kind: 'used', message }
  if (/expired|invalid|token/.test(normalized)) return { kind: 'resend', message }
  return { kind: 'error', message }
}

export function VerifyEmail() {
  const { token } = useParams(); const navigate = useNavigate(); const { refresh } = useAuth()
  const [state, setState] = useState({ status: 'pending', message: '', kind: '' })
  useEffect(() => {
    let current = true
    const verify = async () => {
      if (!token) { setState({ status: 'error', message: 'This verification link is missing its token.', kind: 'resend' }); return }
      try {
        const data = await verifyOnce(token); const message = responseMessage(data, 'Email verified. Your account is ready.')
        const user = await refresh(); if (!current) return
        if (user) { navigate('/profile', { replace: true }); return }
        setState({ status: 'success', kind: 'sign-in', message: `${message} You can now sign in.` })
      } catch (error) {
        try { const user = await refresh(); if (current && user) { navigate('/profile', { replace: true }); return } } catch { /* Show the verification error. */ }
        if (current) { const issue = verificationIssue(error); setState({ status: 'error', message: issue.message, kind: issue.kind }) }
      }
    }
    verify(); return () => { current = false }
  }, [token, refresh, navigate])
  const canSignIn = ['verified', 'used', 'sign-in'].includes(state.kind)
  const canResend = ['resend', 'error', 'used'].includes(state.kind)
  return <AuthLayout title={state.kind === 'verified' ? 'Email already verified' : state.status === 'success' ? 'Email verified' : 'Verifying your email'} subtitle={state.status === 'pending' ? 'We are activating your account.' : 'Your account is ready to use.'}>{state.status === 'pending' && <p className="mt-5 text-sm text-[var(--color-muted)]">Verifying your email…</p>}<Notice error={state.status === 'error' ? state.message : ''} success={state.status === 'success' ? state.message : ''} />{canSignIn && <Link to="/login" className="mt-5 inline-block rounded-xl bg-[var(--color-emerald)] px-4 py-2.5 text-sm font-semibold text-[#06070A]">Sign in</Link>}{canResend && <Link to="/resend-email" className="mt-5 inline-block text-sm text-[var(--color-emerald)]">Resend verification email</Link>}</AuthLayout>
}

export function ForgotPassword() { const { busy, error, success, submit } = useSubmit(async (form) => { await api.forgotPassword({ email: String(form.get('email') || '').trim() }); return 'If that address exists, password-reset instructions have been sent.' }); return <AuthLayout title="Reset your password" subtitle="Enter your account email."><form onSubmit={submit}><Field label="Email" name="email" type="email" autoComplete="email" required /><Notice error={error} success={success} /><Submit disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</Submit></form></AuthLayout> }
export function ResetPassword() { const { token } = useParams(); const { busy, error, success, submit } = useSubmit(async (form) => { if (form.get('password') !== form.get('passwordConfrim')) throw Error('Passwords do not match.'); await api.resetPassword(token, { password: form.get('password'), passwordConfrim: form.get('passwordConfrim') }); return 'Password reset. You can sign in now.' }); return <AuthLayout title="Choose a new password"><form onSubmit={submit}><Field label="New password" name="password" type="password" autoComplete="new-password" minLength="6" required /><Field label="Confirm password" name="passwordConfrim" type="password" autoComplete="new-password" minLength="6" required /><Notice error={error} success={success} /><Submit disabled={busy}>{busy ? 'Saving…' : 'Reset password'}</Submit></form>{success && <Link to="/login" className="mt-4 block text-sm text-[var(--color-emerald)]">Sign in</Link>}</AuthLayout> }
