import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { api, responseMessage } from '@/services/api'
import { friendlyMessage } from '@/utils/friendlyError'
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
    catch (reason) { setError(friendlyMessage(reason)) }
    finally { setBusy(false) }
  }
  return { busy, error, success, submit, setError, setSuccess }
}

/** Where to send someone after signing in: back where they were, otherwise Home. */
const destinationFrom = (location) => {
  const from = location?.state?.from
  if (!from) return '/'
  if (typeof from === 'string') return from
  return `${from.pathname || '/'}${from.search || ''}${from.hash || ''}`
}
const REASON_KEYS = { follow: 'login.reasonFollow', predict: 'login.reasonPredict', challenges: 'login.reasonChallenges' }
const isBlockedAccountError = (reason) => /ban|suspend|disabled|blocked|deleted|deactivat/i.test(reason?.message || '')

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
  const destination = destinationFrom(location)
  const reasonKey = REASON_KEYS[location.state?.reason]
  const [unverified, setUnverified] = useState('')
  const [resending, setResending] = useState(false)
  const [resendError, setResendError] = useState('')
  const { busy, error, submit, setError } = useSubmit(async (form) => {
    const identifier = String(form.get('identifier') || '').trim()
    setUnverified(''); setResendError('')
    try {
      await login({ identifier, password: form.get('password') })
      navigate(destination, { replace: true })
    } catch (reason) {
      if (isUnverifiedError(reason)) {
        setUnverified(identifier)
        throw reason
      }
      // A wrong password / unknown account is the most common failure by far —
      // say so in plain words instead of a bare "Unauthorized".
      if ([400, 401, 403, 404].includes(reason?.status) && !isBlockedAccountError(reason) && !reason?.isNetworkError) {
        throw Error(t('errors.invalidCredentials'))
      }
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
    } catch (reason) { setResendError(friendlyMessage(reason, t('auth.couldNotSendVerification'))) }
    finally { setResending(false) }
  }

  if (loggedIn) return <Navigate to={destination} replace />
  return <AuthLayout title={t('auth.welcomeBack')} subtitle={t('auth.signInSubtitle')}>
    {reasonKey && (
      <p className="mt-4 rounded-xl border border-[var(--color-primary-a25)] bg-[var(--color-primary-a10)] p-3 text-sm leading-relaxed text-[var(--color-white)]" role="status">
        {t(reasonKey)}
      </p>
    )}
    <form onSubmit={submit}>
      <Field label={t('auth.emailOrUsername')} name="identifier" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} required dir="ltr" />
      <Field label={t('auth.password')} name="password" type="password" autoComplete="current-password" required />
      <div className="mt-2 text-end">
        <Link to="/forgot-password" className="inline-flex min-h-11 items-center text-sm font-medium text-[var(--color-emerald)] hover:underline">{t('auth.forgotPassword')}</Link>
      </div>
      <Notice error={error} />
      {unverified && <div className="mt-4 rounded-xl border border-amber-300/20 bg-amber-300/10 p-3 text-sm text-[var(--color-amber)]" role="status">
        <p>{t('auth.emailNotVerified')}</p>
        <button type="button" onClick={resend} disabled={busy || resending} className="mt-2 inline-flex min-h-11 items-center font-semibold text-[var(--color-emerald)] underline underline-offset-4">
          {resending ? t('auth.sendingVerificationEmail') : isEmail(unverified) ? t('auth.resendVerificationEmail') : t('auth.enterEmailToResend')}
        </button>
        {resendError && <p className="mt-2 text-[var(--color-red)]">{resendError}</p>}
      </div>}
      <Submit disabled={busy}>{busy ? t('auth.signingIn') : t('auth.signIn')}</Submit>
    </form>
    <p className="mt-5 text-center text-sm text-[var(--color-muted)]">
      {t('login.newHere')}{' '}
      <Link to="/register" state={location.state} className="inline-flex min-h-11 items-center font-semibold text-[var(--color-emerald)] hover:underline">{t('auth.createAccount')}</Link>
    </p>
  </AuthLayout>
}

export function Register() {
  const { register, loggedIn } = useAuth()
  const { t } = useLanguage()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const confirmTouched = confirmation.length > 0
  const passwordsMatch = password === confirmation
  const { busy, error, success, submit } = useSubmit(async (form) => {
    const pw = String(form.get('password') || '')
    const confirm = String(form.get('passwordConfirm') || '')
    const submittedEmail = String(form.get('email') || '').trim()
    if (pw !== confirm) throw Error(t('auth.passwordsMustMatch'))
    // The "Username" field is sent to the backend as `name` — that's the
    // field the register endpoint expects (confirmed against its Postman
    // collection); the account's separate `username` is set afterwards from
    // Profile settings.
    await register({ name: String(form.get('username') || '').trim(), email: submittedEmail, password: pw, passwordConfirm: confirm })
    setEmail(submittedEmail)
    return t('auth.accountCreated')
  })
  if (loggedIn) return <Navigate to={destinationFrom(location)} replace />
  if (success) return (
    <AuthLayout title={t('auth.checkYourEmail')} subtitle={t('auth.checkYourEmailSubtitle', { email })}>
      <ol className="mt-5 space-y-3 text-sm">
        {['register.step1', 'register.step2', 'register.step3'].map((key, index) => (
          <li key={key} className="flex items-center gap-3">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[var(--color-primary-a14)] text-xs font-bold text-[var(--color-emerald)]">{index + 1}</span>
            <span>{t(key)}</span>
          </li>
        ))}
      </ol>
      <p className="mt-5 rounded-xl bg-white/5 p-3 text-sm text-[var(--color-muted)]">{t('register.spamTip')}</p>
      <div className="mt-5 flex flex-wrap gap-3 text-sm">
        <Link to={`/resend-email?email=${encodeURIComponent(email)}`} className="inline-flex min-h-11 items-center rounded-xl border border-white/10 px-4 py-2.5 font-semibold text-[var(--color-white)]">{t('auth.resendVerificationEmail')}</Link>
        <Link to="/login" state={location.state} className="inline-flex min-h-11 items-center rounded-full bg-[var(--color-emerald)] px-4 py-2.5 font-semibold text-[#06070A]">{t('auth.backToSignIn')}</Link>
      </div>
    </AuthLayout>
  )
  return <AuthLayout title={t('register.title')} subtitle={t('register.subtitle')}>
    <form onSubmit={submit}>
      <Field label={t('auth.username')} name="username" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} hint={t('register.usernameHint')} required />
      <Field label={t('auth.email')} name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} hint={t('register.emailHint')} required dir="ltr" />
      <Field label={t('auth.password')} name="password" type="password" autoComplete="new-password" minLength="6" hint={t('register.passwordHint')} value={password} onChange={(event) => setPassword(event.target.value)} required />
      <Field
        label={t('auth.confirmPassword')}
        name="passwordConfirm"
        type="password"
        autoComplete="new-password"
        minLength="6"
        value={confirmation}
        onChange={(event) => setConfirmation(event.target.value)}
        error={confirmTouched && !passwordsMatch ? t('register.passwordsDiffer') : ''}
        success={confirmTouched && passwordsMatch && password ? t('register.passwordsMatch') : ''}
        required
      />
      <Notice error={error} />
      <Submit disabled={busy}>{busy ? t('auth.creating') : t('auth.createAccount')}</Submit>
    </form>
    <p className="mt-5 text-center text-sm text-[var(--color-muted)]">
      {t('auth.alreadyHaveAccount')}{' '}
      <Link className="inline-flex min-h-11 items-center font-semibold text-[var(--color-emerald)] hover:underline" to="/login" state={location.state}>{t('auth.signIn')}</Link>
    </p>
  </AuthLayout>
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
  return <AuthLayout title={state.kind === 'verified' ? t('auth.emailAlreadyVerified') : state.status === 'success' ? t('auth.emailVerified') : t('auth.verifyingEmail')} subtitle={state.status === 'pending' ? t('auth.verifyingSubtitle') : t('auth.accountReady')}>{state.status === 'pending' && <p className="mt-5 text-sm text-[var(--color-muted)]">{t('auth.verifyingEmail')}</p>}<Notice error={state.status === 'error' ? state.message : ''} success={state.status === 'success' ? state.message : ''} />{canSignIn && <Link to="/login" className="mt-5 inline-block rounded-full bg-[var(--color-emerald)] px-4 py-2.5 text-sm font-semibold text-[#06070A]">{t('auth.signInLink')}</Link>}{canResend && <Link to="/resend-email" className="mt-5 inline-block text-sm text-[var(--color-emerald)]">{t('auth.resendVerificationEmail')}</Link>}</AuthLayout>
}

export function ForgotPassword() { const { t } = useLanguage(); const { busy, error, success, submit } = useSubmit(async (form) => { await api.forgotPassword({ email: String(form.get('email') || '').trim() }); return t('auth.resetLinkSent') }); return <AuthLayout title={t('auth.resetPasswordTitle')} subtitle={t('auth.resetPasswordSubtitle')}><form onSubmit={submit}><Field label={t('auth.email')} name="email" type="email" autoComplete="email" required dir="ltr" /><Notice error={error} success={success} /><Submit disabled={busy}>{busy ? t('auth.sending') : t('auth.sendResetLink')}</Submit></form>{success && <p className="mt-4 text-sm text-[var(--color-muted)]">{t('register.spamTip')}</p>}<Link to="/login" className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-[var(--color-emerald)] hover:underline">{t('auth.backToSignIn')}</Link></AuthLayout> }
export function ResetPassword() { const { t } = useLanguage(); const { token } = useParams(); const { busy, error, success, submit } = useSubmit(async (form) => { if (form.get('password') !== form.get('passwordConfrim')) throw Error(t('auth.passwordsMustMatch')); await api.resetPassword(token, { password: form.get('password'), passwordConfrim: form.get('passwordConfrim') }); return t('auth.passwordReset') }); return <AuthLayout title={t('auth.chooseNewPassword')}><form onSubmit={submit}><Field label={t('auth.newPassword')} name="password" type="password" autoComplete="new-password" minLength="6" hint={t('register.passwordHint')} required /><Field label={t('auth.confirmPassword')} name="passwordConfrim" type="password" autoComplete="new-password" minLength="6" required /><Notice error={error} success={success} /><Submit disabled={busy}>{busy ? t('auth.saving') : t('auth.resetPassword')}</Submit></form>{success && <Link to="/login" className="mt-4 block text-sm text-[var(--color-emerald)]">{t('auth.signInLink')}</Link>}</AuthLayout> }
