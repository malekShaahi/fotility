import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { api, responseMessage } from '@/services/api'
import AuthLayout, { Field, Submit, Notice } from '@/components/auth/AuthLayout'
import { useLanguage } from '@/context/LanguageContext'

function useSubmit(action) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const submit = async (event) => {
    event.preventDefault()
    setBusy(true); setError(''); setSuccess('')
    try { setSuccess((await action(new FormData(event.currentTarget))) || '') }
    catch (reason) { setError(reason?.message || '') }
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
  const { t } = useLanguage()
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
        state: { sentMessage: responseMessage(data, t('auth.resendVerificationEmail') + '.') },
      })
    } catch (reason) { setResendError(reason?.message || t('auth.couldNotSendVerification')) }
    finally { setResending(false) }
  }

  if (loggedIn) return <Navigate to="/profile" replace />
  return <AuthLayout title={t('auth.welcomeBack')} subtitle={t('auth.signInSubtitle')}>
    <form onSubmit={submit}>
      <Field label={t('auth.emailOrUsername')} name="identifier" autoComplete="username" required dir="ltr" />
      <Field label={t('auth.password')} name="password" type="password" autoComplete="current-password" required />
      <Notice error={error} />
      {unverified && <div className="mt-4 rounded-xl border border-amber-300/20 bg-amber-300/10 p-3 text-sm text-amber-100" role="status">
        <p>{t('auth.emailNotVerified')}</p>
        <button type="button" onClick={resend} disabled={busy || resending} className="mt-2 font-semibold text-[var(--color-emerald)] underline underline-offset-4">
          {resending ? t('auth.sendingVerificationEmail') : isEmail(unverified) ? t('auth.resendVerificationEmail') : t('auth.enterEmailToResend')}
        </button>
        {resendError && <p className="mt-2 text-red-300">{resendError}</p>}
      </div>}
      <Submit disabled={busy}>{busy ? t('auth.signingIn') : t('auth.signIn')}</Submit>
    </form>
    <div className="mt-4 flex justify-between text-sm text-[var(--color-muted)]"><Link to="/forgot-password">{t('auth.forgotPassword')}</Link><Link to="/register" className="text-[var(--color-emerald)]">{t('auth.createAccount')}</Link></div>
  </AuthLayout>
}

export function Register() {
  const { register, loggedIn } = useAuth()
  const { t } = useLanguage()
  const [email, setEmail] = useState('')
  const { busy, error, success, submit } = useSubmit(async (form) => {
    const password = String(form.get('password') || '')
    const confirmation = String(form.get('passwordConfrim') || '')
    const submittedEmail = String(form.get('email') || '').trim()
    if (password !== confirmation) throw Error(t('auth.passwordsMustMatch'))
    await register({ username: String(form.get('username') || '').trim(), email: submittedEmail, password, passwordConfrim: confirmation })
    setEmail(submittedEmail)
    return t('auth.accountCreated')
  })
  if (loggedIn) return <Navigate to="/profile" replace />
  if (success) return <AuthLayout title={t('auth.checkYourEmail')} subtitle={t('auth.checkYourEmailSubtitle', { email })}><Notice success={success} /><div className="mt-5 flex flex-wrap gap-3 text-sm"><Link to={`/resend-email?email=${encodeURIComponent(email)}`} className="rounded-xl bg-[var(--color-emerald)] px-4 py-2.5 font-semibold text-[#06070A]">{t('auth.resendVerificationEmail')}</Link><Link to="/login" className="rounded-xl border border-white/10 px-4 py-2.5 text-[var(--color-muted)]">{t('auth.backToSignIn')}</Link></div></AuthLayout>
  return <AuthLayout title="Create account" subtitle="Join Fotility. You’ll verify your email before signing in."><form onSubmit={submit}><Field label="Username" name="username" autoComplete="username" required /><Field label="Email" name="email" type="email" autoComplete="email" required /><Field label="Password" name="password" type="password" autoComplete="new-password" minLength="6" required /><Field label="Confirm password" name="passwordConfrim" type="password" autoComplete="new-password" minLength="6" required /><Notice error={error} /><Submit disabled={busy}>{busy ? 'Creating…' : 'Create account'}</Submit></form><p className="mt-4 text-sm text-[var(--color-muted)]">Already have an account? <Link className="text-[var(--color-emerald)]" to="/login">Sign in</Link></p></AuthLayout>
}

export function ResendEmail() {
  const { t } = useLanguage()
  const location = useLocation()
  const initialEmail = useMemo(() => new URLSearchParams(location.search).get('email') || '', [location.search])
  const [email, setEmail] = useState(initialEmail)
  const { busy, error, success, submit, setSuccess } = useSubmit(async (form) => responseMessage(await api.resendEmail(String(form.get('email') || '').trim()), t('auth.resendVerificationEmail') + '.'))
  useEffect(() => { setEmail(initialEmail) }, [initialEmail])
  useEffect(() => { if (location.state?.sentMessage) setSuccess(location.state.sentMessage) }, [location.state, setSuccess])
  return <AuthLayout title={t('auth.resendEmailTitle')} subtitle={t('auth.resendEmailSubtitle')}><form onSubmit={submit}><Field label={t('auth.email')} name="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required dir="ltr" /><Notice error={error} success={success} /><Submit disabled={busy}>{busy ? t('auth.sending') : t('auth.resendEmail')}</Submit></form>{success && <p className="mt-4 text-sm text-[var(--color-muted)]">{t('auth.linkWillTakeYouBack')}</p>}<Link to="/login" className="mt-4 block text-sm text-[var(--color-emerald)]">{t('auth.backToSignIn')}</Link></AuthLayout>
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
  const { t } = useLanguage()
  const { token } = useParams(); const navigate = useNavigate(); const { refresh } = useAuth()
  const [state, setState] = useState({ status: 'pending', message: '', kind: '' })
  useEffect(() => {
    let current = true
    const verify = async () => {
      if (!token) { setState({ status: 'error', message: t('auth.somethingWentWrong'), kind: 'resend' }); return }
      try {
        const data = await verifyOnce(token); const message = responseMessage(data, t('auth.accountReady'))
        const user = await refresh(); if (!current) return
        if (user) { navigate('/profile', { replace: true }); return }
        setState({ status: 'success', kind: 'sign-in', message: message })
      } catch (error) {
        try { const user = await refresh(); if (current && user) { navigate('/profile', { replace: true }); return } } catch { /* Show the verification error. */ }
        if (current) { const issue = verificationIssue(error); setState({ status: 'error', message: issue.message, kind: issue.kind }) }
      }
    }
    verify(); return () => { current = false }
  }, [token, refresh, navigate])
  const canSignIn = ['verified', 'used', 'sign-in'].includes(state.kind)
  const canResend = ['resend', 'error', 'used'].includes(state.kind)
  return <AuthLayout title={state.kind === 'verified' ? t('auth.emailAlreadyVerified') : state.status === 'success' ? t('auth.emailVerified') : t('auth.verifyingEmail')} subtitle={state.status === 'pending' ? t('auth.verifyingSubtitle') : t('auth.accountReady')}>{state.status === 'pending' && <p className="mt-5 text-sm text-[var(--color-muted)]">{t('auth.verifyingEmail')}</p>}<Notice error={state.status === 'error' ? state.message : ''} success={state.status === 'success' ? state.message : ''} />{canSignIn && <Link to="/login" className="mt-5 inline-block rounded-xl bg-[var(--color-emerald)] px-4 py-2.5 text-sm font-semibold text-[#06070A]">{t('auth.signInLink')}</Link>}{canResend && <Link to="/resend-email" className="mt-5 inline-block text-sm text-[var(--color-emerald)]">{t('auth.resendVerificationEmail')}</Link>}</AuthLayout>
}

export function ForgotPassword() { const { t } = useLanguage(); const { busy, error, success, submit } = useSubmit(async (form) => { await api.forgotPassword({ email: String(form.get('email') || '').trim() }); return t('auth.resetLinkSent') }); return <AuthLayout title={t('auth.resetPasswordTitle')} subtitle={t('auth.resetPasswordSubtitle')}><form onSubmit={submit}><Field label={t('auth.email')} name="email" type="email" autoComplete="email" required dir="ltr" /><Notice error={error} success={success} /><Submit disabled={busy}>{busy ? t('auth.sending') : t('auth.sendResetLink')}</Submit></form></AuthLayout> }
export function ResetPassword() { const { t } = useLanguage(); const { token } = useParams(); const { busy, error, success, submit } = useSubmit(async (form) => { if (form.get('password') !== form.get('passwordConfrim')) throw Error(t('auth.passwordsMustMatch')); await api.resetPassword(token, { password: form.get('password'), passwordConfrim: form.get('passwordConfrim') }); return t('auth.passwordReset') }); return <AuthLayout title={t('auth.chooseNewPassword')}><form onSubmit={submit}><Field label={t('auth.newPassword')} name="password" type="password" autoComplete="new-password" minLength="6" required /><Field label={t('auth.confirmPassword')} name="passwordConfrim" type="password" autoComplete="new-password" minLength="6" required /><Notice error={error} success={success} /><Submit disabled={busy}>{busy ? t('auth.saving') : t('auth.resetPassword')}</Submit></form>{success && <Link to="/login" className="mt-4 block text-sm text-[var(--color-emerald)]">{t('auth.signInLink')}</Link>}</AuthLayout> }
