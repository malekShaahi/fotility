import { useState, useEffect, useCallback, useRef, forwardRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Loader2, Lock, CheckCircle2, AlertCircle, LogIn, Minus, Plus } from 'lucide-react'
import { api, errorMessage } from '@/services/api'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import TeamLogo from '@/components/ui/TeamLogo'
import { useToast } from '@/context/ToastContext'
import { friendlyMessage } from '@/utils/friendlyError'

/**
 * User prediction form for a match.
 *
 * States:
 *  1. No prediction + match not started → form
 *  2. Existing prediction + match not started → pre-filled editable form
 *  3. Existing prediction + match started  → locked display
 *  4. No prediction + match started        → "Prediction closed"
 *  5. Prediction evaluated                 → evaluated locked display
 */
export default function UserPrediction({ matchId, home, away, status }) {
  const { loggedIn, loading: authLoading } = useAuth()
  const { t } = useLanguage()
  const toast = useToast()
  const location = useLocation()

  const hasStarted = !!status?.started
  const isCancelled = !!status?.cancelled
  const isFinished = !!status?.finished
  const isLocked = hasStarted || isCancelled || isFinished

  // ── Prediction state ──
  const [prediction, setPrediction] = useState(null)   // { homeScore, awayScore, evaluated }
  const [fetching, setFetching] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)
  const [locked, setLocked] = useState(isLocked)        // may become true from API error

  const homeInput = useState('')
  const awayInput = useState('')
  const [homeVal, setHomeVal] = homeInput
  const [awayVal, setAwayVal] = awayInput
  const homeRef = useRef(null)
  const awayRef = useRef(null)
  const mountedRef = useRef(true)
  const requestSeqRef = useRef(0)

  const homeName = home?.name ?? 'Home'
  const awayName = away?.name ?? 'Away'
  const homeLogo = home?.logo ?? null
  const awayLogo = away?.logo ?? null

  // ── Fetch existing prediction ──
  // A prediction request can finish after the user has already navigated to
  // another match. Guard every response with a sequence id so an old match
  // can never paint its prediction into the new match.
  const fetchPrediction = useCallback(async () => {
    const requestId = ++requestSeqRef.current

    setPrediction(null)
    setHomeVal('')
    setAwayVal('')
    setSubmitError(null)
    setLocked(isLocked)

    if (!loggedIn || !matchId) {
      setFetching(false)
      return
    }

    setFetching(true)

    try {
      const res = await api.getPrediction(matchId)

      if (!mountedRef.current || requestId !== requestSeqRef.current) return

      const pred = res?.prediction ?? res?.data?.prediction ?? null
      setPrediction(pred)

      if (pred) {
        setHomeVal(String(pred.homeScore ?? ''))
        setAwayVal(String(pred.awayScore ?? ''))
      }
    } catch (err) {
      if (!mountedRef.current || requestId !== requestSeqRef.current) return
      // 404/no prediction is a normal state. Do not retain the previous match.
      setPrediction(null)
      setHomeVal('')
      setAwayVal('')
    } finally {
      if (mountedRef.current && requestId === requestSeqRef.current) {
        setFetching(false)
      }
    }
  }, [loggedIn, matchId, isLocked])

  useEffect(() => {
    mountedRef.current = true
    fetchPrediction()
    return () => {
      mountedRef.current = false
      requestSeqRef.current += 1
    }
  }, [fetchPrediction])

  // Keep the UI lock synchronized with the current match. This is important
  // when a match detail component is reused while its match/status changes.
  useEffect(() => {
    setLocked(isLocked)
  }, [isLocked])

  // ── Validate & parse score input ──
  const parseScore = (value) => {
    if (value === '' || value === undefined || value === null) return undefined
    const trimmed = String(value).trim()
    if (!/^\d+$/.test(trimmed)) return null       // invalid (non-integer)
    const n = parseInt(trimmed, 10)
    return n >= 0 ? n : null                       // reject negatives
  }

  const handleScoreChange = (setter) => (e) => {
    const raw = e.target.value
    // Allow empty or non-negative integers only
    if (raw === '' || /^\d+$/.test(raw)) {
      setter(raw)
      if (submitError) setSubmitError(null)
    }
  }

  const bump = (setter, current, delta) => {
    const n = parseScore(current)
    const base = typeof n === 'number' ? n : (delta > 0 ? 0 : 1)
    setter(String(Math.min(99, Math.max(0, base + delta))))
    setSubmitError(null)
  }

  const handleKeyDown = (e, nextRef) => {
    if (e.key === 'Enter' || e.key === 'Tab') {
      if (nextRef) {
        e.preventDefault()
        nextRef.current?.focus()
      }
    }
  }

  // ── Submit prediction ──
  const handleSubmit = async () => {
    const homeScore = parseScore(homeVal)
    const awayScore = parseScore(awayVal)

    if (homeScore === null || awayScore === null) {
      setSubmitError(t('prediction.enterValidScores'))
      return
    }
    if (homeScore === undefined || awayScore === undefined) {
      setSubmitError(t('prediction.enterBothToSubmit'))
      return
    }

    setSubmitting(true)
    setSubmitError(null)

    try {
      await api.submitPrediction(matchId, { homeScore, awayScore })
      if (!mountedRef.current) return
      setPrediction({ homeScore, awayScore, evaluated: false })
      setHomeVal(String(homeScore))
      setAwayVal(String(awayScore))
      toast.success(t('predictx.savedToast'))
    } catch (err) {
      if (!mountedRef.current) return
      const msg = errorMessage(err.data, '')
      // If backend says match has started, lock immediately
      if (msg.toLowerCase().includes('start') || msg.toLowerCase().includes('closed') || msg.toLowerCase().includes('lock')) {
        setLocked(true)
        setSubmitError(t('prediction.matchStarted'))
      } else if (err.status === 401 || err.status === 403) {
        setSubmitError(t('prediction.pleaseLogin'))
      } else {
        setSubmitError(msg || friendlyMessage(err, t('prediction.failedToSave')))
      }
    } finally {
      if (mountedRef.current) setSubmitting(false)
    }
  }

  // ── Loading skeleton ──
  if (authLoading || (loggedIn && fetching)) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-5 w-36" />
        <div className="flex items-center justify-center gap-6">
          <div className="skeleton h-14 w-14 rounded-full" />
          <div className="flex items-center gap-3">
            <div className="skeleton h-12 w-12 rounded-xl" />
            <span className="text-lg text-[var(--color-muted-dim)]">—</span>
            <div className="skeleton h-12 w-12 rounded-xl" />
          </div>
          <div className="skeleton h-14 w-14 rounded-full" />
        </div>
      </div>
    )
  }

  // ── Not logged in ──
  if (!loggedIn) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center">
        <div
          className="w-12 h-12 rounded-full flex items-center justify-center mb-3"
          style={{ background: 'var(--color-primary-a10)' }}
        >
          <LogIn className="w-5 h-5 text-[var(--color-emerald)]" />
        </div>
        <p className="text-sm text-[var(--color-muted)] mb-3">
          {t('prediction.loginToPredict')}
        </p>
        <Link
          to="/login"
          state={{ from: location, reason: 'predict' }}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-5 py-2 text-sm font-semibold transition"
          style={{
            background: 'var(--color-primary-a15)',
            color: 'var(--color-emerald)',
            border: '1px solid var(--color-primary-a28)',
          }}
        >
          <LogIn className="w-3.5 h-3.5" />
          {t('prediction.login')}
        </Link>
      </div>
    )
  }

  // Evaluated predictions must be checked BEFORE the generic lock.
  // Finished matches are locked too, so the old order made the evaluated
  // state unreachable and displayed only "Prediction closed".
  if (prediction?.evaluated) {
    return (
      <LockedPrediction
        homeScore={prediction.homeScore}
        awayScore={prediction.awayScore}
        homeName={homeName}
        awayName={awayName}
        homeLogo={homeLogo}
        awayLogo={awayLogo}
        evaluated={true}
      />
    )
  }

  // ── Locked state (match started / cancelled / finished, or API locked it) ──
  if (locked) {
    if (prediction) {
      return (
        <LockedPrediction
          homeScore={prediction.homeScore}
          awayScore={prediction.awayScore}
          homeName={homeName}
          awayName={awayName}
          homeLogo={homeLogo}
          awayLogo={awayLogo}
          evaluated={false}
        />
      )
    }
    return (
      <div className="rounded-2xl border border-[color-mix(in_srgb,var(--color-white)_8%,transparent)] bg-[color-mix(in_srgb,var(--color-white)_3%,transparent)] flex flex-col items-center justify-center py-8 text-center">
        <div className="w-11 h-11 rounded-full flex items-center justify-center mb-3 bg-[color-mix(in_srgb,var(--color-white)_5%,transparent)]">
          <Lock className="w-5 h-5 text-[var(--color-muted-dim)]" />
        </div>
        <p className="text-sm font-medium">{t('prediction.predictionClosed')}</p>
        <p className="text-xs text-[var(--color-muted-dim)] mt-1">{t('prediction.lockedAfterKickoff')}</p>
      </div>
    )
  }

  // ── Prediction form (match not started) ──
  const canSubmit = !submitting && homeVal.trim() !== '' && awayVal.trim() !== ''
  const isDirty = (parseScore(homeVal) !== prediction?.homeScore) || (parseScore(awayVal) !== prediction?.awayScore)

  return (
    <div className="rounded-2xl border border-[color-mix(in_srgb,var(--color-white)_8%,transparent)] bg-white/[.025] p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3 mb-5">
        <div>
          <p className="text-sm font-semibold">{t('prediction.predictScore')}</p>
          <p className="mt-0.5 text-xs text-[var(--color-muted-dim)]">
            {t('predictx.howTo')} {t('prediction.lockedWhenStarts')}
          </p>
        </div>
        {prediction && (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--color-primary-a20)] bg-[var(--color-primary-a08)] px-2.5 py-1 text-xs font-semibold text-[var(--color-emerald)]">
            <CheckCircle2 className="h-3 w-3" />
            {t('prediction.saved')}
          </span>
        )}
      </div>

      {/* One row per team: who it is on the left, − score + on the right. Stays readable on a 320px phone. */}
      <div className="space-y-3">
        {[
          { key: 'home', name: homeName, logo: homeLogo, value: homeVal, set: setHomeVal, ref: homeRef, next: awayRef },
          { key: 'away', name: awayName, logo: awayLogo, value: awayVal, set: setAwayVal, ref: awayRef, next: null },
        ].map((row) => (
          <div key={row.key} className="flex items-center justify-between gap-3">
            <PredictionTeam name={row.name} logo={row.logo} align="left" />
            <Stepper
              onMinus={() => bump(row.set, row.value, -1)}
              onPlus={() => bump(row.set, row.value, 1)}
              minusLabel={t('predictx.decrease', { team: row.name })}
              plusLabel={t('predictx.increase', { team: row.name })}
              disabled={submitting}
            >
              <ScoreInput
                ref={row.ref}
                value={row.value}
                onChange={(e) => { handleScoreChange(row.set)(e); setSubmitError(null) }}
                onKeyDown={(e) => handleKeyDown(e, row.next)}
                disabled={submitting}
                ariaLabel={`${row.name} predicted score`}
              />
            </Stepper>
          </div>
        ))}
      </div>

      {submitError && (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2 rounded-xl border border-red-400/15 bg-red-400/[.06] px-3 py-2.5 text-xs text-[var(--color-red)]"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      <div className="mt-5 flex items-center justify-between gap-3">
        <span className="text-xs text-[var(--color-muted-dim)]">
          {prediction ? (isDirty ? t('prediction.changesNotSaved') : t('prediction.upToDate')) : t('prediction.enterBothScores')}
        </span>

        <button
          type="button"
          onClick={handleSubmit}
          disabled={!canSubmit || submitting}
          className="inline-flex min-h-11 min-w-[145px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all disabled:cursor-not-allowed"
          style={{
            background: canSubmit && !submitting ? 'var(--color-emerald)' : 'var(--color-primary-a10)',
            color: canSubmit && !submitting ? 'var(--color-void)' : 'var(--color-muted-dim)',
            border: canSubmit && !submitting ? 'none' : '1px solid var(--color-primary-a15)',
          }}
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {t('prediction.saving')}
            </>
          ) : prediction ? (
            <>
              <CheckCircle2 className="h-4 w-4" />
              {isDirty ? t('prediction.updatePrediction') : t('prediction.saved')}
            </>
          ) : (
            <>
              <CheckCircle2 className="h-4 w-4" />
              {t('prediction.savePrediction')}
            </>
          )}
        </button>
      </div>
    </div>
  )

}

function PredictionTeam({ name, logo }) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2.5">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[color-mix(in_srgb,var(--color-white)_8%,transparent)] bg-black/10">
        <TeamLogo name={name} src={logo} size={32} />
      </span>
      <span className="min-w-0 text-sm font-semibold leading-tight">{name}</span>
    </div>
  )
}

/* ── Locked prediction display ── */
function LockedPrediction({ homeScore, awayScore, homeName, awayName, homeLogo, awayLogo, evaluated }) {
  const { t } = useLanguage()
  return (
    <div className="flex flex-col items-center py-4">
      <div className="flex items-center justify-center gap-4 sm:gap-6">
        <div className="flex flex-col items-center gap-2 flex-1 min-w-0 max-w-[120px]">
          <TeamLogo name={homeName} src={homeLogo} size={40} />
          <span className="text-xs font-semibold truncate w-full text-center">{homeName}</span>
        </div>

        <div className="flex items-center gap-2.5">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center font-display text-xl font-bold tabular-nums"
            style={{
              background: 'color-mix(in srgb, var(--color-white) 4%, transparent)',
              color: 'var(--color-emerald)',
            }}
          >
            {homeScore ?? 0}
          </div>
          <span className="text-lg font-display font-bold text-[var(--color-muted-dim)] select-none">—</span>
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center font-display text-xl font-bold tabular-nums"
            style={{
              background: 'color-mix(in srgb, var(--color-white) 4%, transparent)',
              color: 'var(--color-electric)',
            }}
          >
            {awayScore ?? 0}
          </div>
        </div>

        <div className="flex flex-col items-center gap-2 flex-1 min-w-0 max-w-[120px]">
          <TeamLogo name={awayName} src={awayLogo} size={40} />
          <span className="text-xs font-semibold truncate w-full text-center">{awayName}</span>
        </div>
      </div>

      {evaluated && (
        <p className="text-xs text-[var(--color-muted)] mt-3 flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-[var(--color-emerald)]" />
          {t('prediction.evaluated')}
        </p>
      )}
    </div>
  )
}

/* ── −  [score]  + ── big tap targets so nobody has to fight a tiny keyboard field ── */
function Stepper({ onMinus, onPlus, minusLabel, plusLabel, disabled, children }) {
  const btn = 'grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[color-mix(in_srgb,var(--color-white)_12%,transparent)] bg-[color-mix(in_srgb,var(--color-white)_6%,transparent)] text-[var(--color-white)] transition hover:bg-white/10 active:scale-95 disabled:opacity-50'
  return (
    <div className="flex items-center gap-1.5">
      <button type="button" onClick={onMinus} disabled={disabled} aria-label={minusLabel} className={btn}><Minus className="h-4 w-4" aria-hidden="true" /></button>
      {children}
      <button type="button" onClick={onPlus} disabled={disabled} aria-label={plusLabel} className={btn}><Plus className="h-4 w-4" aria-hidden="true" /></button>
    </div>
  )
}

/* ── Score input field ── */
const ScoreInput = forwardRef(function ScoreInput({ value, onChange, onKeyDown, disabled, ariaLabel }, ref) {
  return (
    <input
      ref={ref}
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      value={value}
      onChange={onChange}
      onKeyDown={onKeyDown}
      disabled={disabled}
      aria-label={ariaLabel}
      placeholder="?"
      className="w-12 h-12 rounded-xl text-center font-display text-xl font-bold tabular-nums focus:outline-none transition-colors"
      style={{
        background: 'color-mix(in srgb, var(--color-white) 5%, transparent)',
        border: '1px solid color-mix(in srgb, var(--color-white) 10%, transparent)',
        color: 'var(--color-white)',
        caretColor: 'var(--color-emerald)',
      }}
    />
  )
})


