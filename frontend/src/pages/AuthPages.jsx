import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { api, responseMessage } from '@/services/api'
import AuthLayout, { Field, Submit, Notice } from '@/components/auth/AuthLayout'
function useSubmit(action) { const [busy,setBusy]=useState(false),[error,setError]=useState(''),[success,setSuccess]=useState(''); const submit=async(e)=>{e.preventDefault();setBusy(true);setError('');setSuccess('');try { const message=await action(new FormData(e.currentTarget)); setSuccess(message||'Done.') } catch(e) { setError(e.message||'Something went wrong.') } finally {setBusy(false)} }; return {busy,error,success,submit} }
export function Login() { const { login, loggedIn }=useAuth(), nav=useNavigate(), location=useLocation(); const {busy,error,submit}=useSubmit(async f=>{await login({identifier:f.get('identifier'),password:f.get('password')});nav(location.state?.from?.pathname || '/profile')}); if(loggedIn)return <Navigate to="/profile" replace/>; return <AuthLayout title="Welcome back" subtitle="Sign in to manage your football account."><form onSubmit={submit}><Field label="Email or username" name="identifier" required/><Field label="Password" name="password" type="password" required/><Notice error={error}/><Submit disabled={busy}>{busy?'Signing in…':'Sign in'}</Submit></form><div className="mt-4 flex justify-between text-sm text-[var(--color-muted)]"><Link to="/forgot-password">Forgot password?</Link><Link to="/register" className="text-[var(--color-emerald)]">Create account</Link></div></AuthLayout> }
export function Register() { const {register,loggedIn}=useAuth(); const [email,setEmail]=useState(''); const {busy,error,success,submit}=useSubmit(async f=>{const password=f.get('password'), submittedEmail=String(f.get('email')||'');if(password!==f.get('passwordConfrim'))throw Error('Passwords do not match.');await register({username:f.get('username'),email:submittedEmail,password,passwordConfrim:f.get('passwordConfrim')});setEmail(submittedEmail);return 'Account created. Verify your email before signing in.'});if(loggedIn)return <Navigate to="/profile" replace/>; if(success)return <AuthLayout title="Check your email" subtitle={`We sent a verification link to ${email}. Verify it to activate your account.`}><Notice success={success}/><div className="mt-5 flex flex-wrap gap-3 text-sm"><Link to={`/resend-email?email=${encodeURIComponent(email)}`} className="rounded-xl bg-[var(--color-emerald)] px-4 py-2.5 font-semibold text-[#06070A]">Resend verification email</Link><Link to="/login" className="rounded-xl border border-white/10 px-4 py-2.5 text-[var(--color-muted)]">Back to sign in</Link></div></AuthLayout>;return <AuthLayout title="Create account" subtitle="Join Fotility. You’ll verify your email before signing in."><form onSubmit={submit}><Field label="Username" name="username" required/><Field label="Email" name="email" type="email" required/><Field label="Password" name="password" type="password" required/><Field label="Confirm password" name="passwordConfrim" type="password" required/><Notice error={error}/><Submit disabled={busy}>{busy?'Creating…':'Create account'}</Submit></form><p className="mt-4 text-sm text-[var(--color-muted)]">Already have an account? <Link className="text-[var(--color-emerald)]" to="/login">Sign in</Link></p></AuthLayout> }
export function ResendEmail() { const location=useLocation(), [email,setEmail]=useState(new URLSearchParams(location.search).get('email')||''); const {busy,error,success,submit}=useSubmit(async f=>{const data=await api.resendEmail(String(f.get('email')||''));return responseMessage(data, 'Verification email sent.');}); return <AuthLayout title="Resend verification email" subtitle="Enter the address you used to create your account."><form onSubmit={submit}><Field label="Email" name="email" type="email" value={email} onChange={e=>setEmail(e.target.value)} required/><Notice error={error} success={success}/><Submit disabled={busy}>{busy?'Sending…':'Resend email'}</Submit></form><Link to="/login" className="mt-4 block text-sm text-[var(--color-emerald)]">Back to sign in</Link></AuthLayout> }
const verificationRequests = new Map()
const verifyOnce = (token) => { if (!verificationRequests.has(token)) verificationRequests.set(token, api.verifyEmail(token)); return verificationRequests.get(token) }
const verificationIssue = (error) => {
  const message = error?.message || 'Unable to verify this email.'
  const normalized = message.toLowerCase()
  if (/already.{0,30}verif|previously.{0,30}verif/.test(normalized)) return { kind: 'verified', message }
  // A used link can mean the account was already activated. Let the user sign in
  // and keep resend available in case the backend meant a stale link instead.
  if (/used/.test(normalized)) return { kind: 'used', message }
  if (/expired|invalid|token/.test(normalized)) return { kind: 'resend', message }
  return { kind: 'error', message }
}
export function VerifyEmail() {
  const { token } = useParams()
  const navigate = useNavigate()
  const { refresh } = useAuth()
  const [state, setState] = useState({ status: 'pending', message: '', kind: '' })

  useEffect(() => {
    let current = true

    const verifyAndRestoreSession = async () => {
      if (!token) {
        setState({ status: 'error', message: 'This verification link is missing its token.', kind: 'resend' })
        return
      }

      try {
        const data = await verifyOnce(token)
        const message = responseMessage(data, 'Email verified. Your session is ready.')

        // Verification creates an HTTP-only cookie on the backend. The browser cannot
        // read that cookie directly, so load /me to turn it into frontend auth state.
        const authenticatedUser = await refresh()
        if (!current) return

        if (authenticatedUser) {
          navigate('/profile', { replace: true })
          return
        }

        setState({
          status: 'error',
          kind: 'session',
          message: `${message} We could not load the new session. Please make sure cookies are allowed and try again.`,
        })
      } catch (error) {
        // A repeated/previously-used verification link may still have a valid session.
        try {
          const authenticatedUser = await refresh()
          if (current && authenticatedUser) {
            navigate('/profile', { replace: true })
            return
          }
        } catch { /* Keep the original verification error below. */ }

        if (current) {
          const issue = verificationIssue(error)
          setState({ status: 'error', message: issue.message, kind: issue.kind })
        }
      }
    }

    verifyAndRestoreSession()
    return () => { current = false }
  }, [token, refresh, navigate])

  const alreadyVerified = state.kind === 'verified'
  const canSignIn = alreadyVerified || state.kind === 'used' || state.kind === 'session'
  const canResend = state.kind === 'resend' || state.kind === 'error' || state.kind === 'used' || state.kind === 'session'

  return <AuthLayout title={alreadyVerified ? 'Email already verified' : 'Verifying your email'} subtitle={alreadyVerified ? 'Your account is ready.' : 'We are activating your account and restoring your session.'}>{state.status === 'pending' && <p className="mt-5 text-sm text-[var(--color-muted)]">Verifying and signing you in…</p>}<Notice error={state.status === 'error' && !alreadyVerified ? state.message : ''} success={alreadyVerified ? state.message : ''}/>{canSignIn && <button onClick={() => navigate('/login')} className="mt-5 rounded-xl bg-[var(--color-emerald)] px-4 py-2.5 text-sm font-semibold text-[#06070A]">Sign in manually</button>}{canResend && <Link to="/resend-email" className="mt-5 ml-3 inline-block text-sm text-[var(--color-emerald)]">Resend verification email</Link>}</AuthLayout>
}
export function ForgotPassword() { const {busy,error,success,submit}=useSubmit(async f=>{await api.forgotPassword({email:f.get('email')});return 'If that address exists, password-reset instructions have been sent.'});return <AuthLayout title="Reset your password" subtitle="Enter your account email."><form onSubmit={submit}><Field label="Email" name="email" type="email" required/><Notice error={error} success={success}/><Submit disabled={busy}>{busy?'Sending…':'Send reset link'}</Submit></form></AuthLayout> }
export function ResetPassword() { const {token}=useParams();const {busy,error,success,submit}=useSubmit(async f=>{if(f.get('password')!==f.get('passwordConfrim'))throw Error('Passwords do not match.');await api.resetPassword(token,{password:f.get('password'),passwordConfrim:f.get('passwordConfrim')});return 'Password reset. You can sign in now.'});return <AuthLayout title="Choose a new password"><form onSubmit={submit}><Field label="New password" name="password" type="password" required/><Field label="Confirm password" name="passwordConfrim" type="password" required/><Notice error={error} success={success}/><Submit disabled={busy}>{busy?'Saving…':'Reset password'}</Submit></form>{success&&<Link to="/login" className="mt-4 block text-sm text-[var(--color-emerald)]">Sign in</Link>}</AuthLayout> }
