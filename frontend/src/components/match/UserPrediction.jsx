import { useState, useEffect, useCallback, useRef, forwardRef } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, Lock, CheckCircle2, AlertCircle, LogIn } from 'lucide-react'
import { api, errorMessage } from '@/services/api'
import { useAuth } from '@/context/AuthContext'
import TeamLogo from '@/components/ui/TeamLogo'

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

  const homeName = home?.name ?? 'Home'
  const awayName = away?.name ?? 'Away'
  const homeLogo = home?.logo ?? null
  const awayLogo = away?.logo ?? null

  // ── Fetch existing prediction ──
  const fetchPrediction = useCallback(async () => {
    if (!loggedIn || !matchId) {
      setFetching(false)
      return
    }
    try {
      const res = await api.getPrediction(matchId)
      const pred = res?.prediction ?? res?.data?.prediction ?? null
      if (pred) {
        setPrediction(pred)
        setHomeVal(String(pred.homeScore ?? ''))
        setAwayVal(String(pred.awayScore ?? ''))
      }
    } catch (err) {
      // 404 or no prediction — that's fine, show empty form
    } finally {
      if (mountedRef.current) setFetching(false)
    }
  }, [loggedIn, matchId])

  useEffect(() => {
    mountedRef.current = true
    fetchPrediction()
    return () => { mountedRef.current = false }
  }, [fetchPrediction])

  // Lock if match status changes to started/cancelled/finished
  useEffect(() => {
    if (isLocked) setLocked(true)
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
      setSubmitError('Enter valid scores (0 or more).')
      return
    }
    if (homeScore === undefined || awayScore === undefined) {
      setSubmitError('Enter both scores to submit your prediction.')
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
    } catch (err) {
      if (!mountedRef.current) return
      const msg = errorMessage(err.data, '')
      // If backend says match has started, lock immediately
      if (msg.toLowerCase().includes('start') || msg.toLowerCase().includes('closed') || msg.toLowerCase().includes('lock')) {
        setLocked(true)
        setSubmitError('Prediction closed — the match has already started.')
      } else if (err.status === 401 || err.status === 403) {
        setSubmitError('Please log in to submit a prediction.')
      } else {
        setSubmitError(msg || 'Failed to save prediction. Try again.')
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
          Log in to predict the score
        </p>
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium transition"
          style={{
            background: 'var(--color-primary-a15)',
            color: 'var(--color-emerald)',
            border: '1px solid var(--color-primary-a28)',
          }}
        >
          <LogIn className="w-3.5 h-3.5" />
          Log in
        </Link>
      </div>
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
          evaluated={prediction.evaluated}
        />
      )
    }
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center">
        <div
          className="w-12 h-12 rounded-full flex items-center justify-center mb-3"
          style={{ background: 'rgba(255,255,255,0.04)' }}
        >
          <Lock className="w-5 h-5 text-[var(--color-muted-dim)]" />
        </div>
        <p className="text-sm text-[var(--color-muted)]">Prediction closed</p>
      </div>
    )
  }

  // ── Evaluated prediction (finished match, prediction was evaluated) ──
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

  // ── Prediction form (match not started) ──
  const canSubmit = !submitting && (homeVal.trim() !== '' || awayVal.trim() !== '')
  const isDirty = (parseScore(homeVal) !== prediction?.homeScore) || (parseScore(awayVal) !== prediction?.awayScore)

  return (
    <div>
      {/* Team row + score inputs */}
      <div className="flex items-center justify-center gap-4 sm:gap-6">
        {/* Home team */}
        <div className="flex flex-col items-center gap-2 flex-1 min-w-0 max-w-[120px]">
          <TeamLogo name={homeName} src={homeLogo} size={40} />
          <span className="text-xs font-semibold truncate w-full text-center">{homeName}</span>
        </div>

        {/* Score inputs */}
        <div className="flex items-center gap-2.5">
          <ScoreInput
            ref={homeRef}
            value={homeVal}
            onChange={(e) => { handleScoreChange(setHomeVal)(e); setSubmitError(null) }}
            onKeyDown={(e) => handleKeyDown(e, awayRef)}
            disabled={submitting}
            ariaLabel={`${homeName} score`}
          />
          <span className="text-lg font-display font-bold text-[var(--color-muted-dim)] select-none">—</span>
          <ScoreInput
            ref={awayRef}
            value={awayVal}
            onChange={(e) => { handleScoreChange(setAwayVal)(e); setSubmitError(null) }}
            onKeyDown={(e) => handleKeyDown(e, null)}
            disabled={submitting}
            ariaLabel={`${awayName} score`}
          />
        </div>

        {/* Away team */}
        <div className="flex flex-col items-center gap-2 flex-1 min-w-0 max-w-[120px]">
          <TeamLogo name={awayName} src={awayLogo} size={40} />
          <span className="text-xs font-semibold truncate w-full text-center">{awayName}</span>
        </div>
      </div>

      {/* Error */}
      {submitError && (
        <div className="flex items-center gap-2 mt-4 text-[var(--color-red)]">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span className="text-xs">{submitError}</span>
        </div>
      )}

      {/* Submit */}
      <div className="flex justify-center mt-4">
        <button
          onClick={handleSubmit}
          disabled={!canSubmit || submitting}
          className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-all"
          style={{
            background: canSubmit && !submitting
              ? 'var(--color-emerald)'
              : 'var(--color-primary-a10)',
            color: canSubmit && !submitting
              ? 'var(--color-void)'
              : 'var(--color-muted-dim)',
            border: canSubmit && !submitting
              ? 'none'
              : '1px solid var(--color-primary-a15)',
          }}
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Saving…
            </>
          ) : prediction ? (
            <>
              <CheckCircle2 className="w-4 h-4" />
              {isDirty ? 'Update prediction' : 'Prediction saved'}
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4" />
              Submit prediction
            </>
          )}
        </button>
      </div>
    </div>
  )
}

/* ── Locked prediction display ── */
function LockedPrediction({ homeScore, awayScore, homeName, awayName, homeLogo, awayLogo, evaluated }) {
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
              background: 'rgba(255,255,255,0.04)',
              color: 'var(--color-emerald)',
            }}
          >
            {homeScore ?? 0}
          </div>
          <span className="text-lg font-display font-bold text-[var(--color-muted-dim)] select-none">—</span>
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center font-display text-xl font-bold tabular-nums"
            style={{
              background: 'rgba(255,255,255,0.04)',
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
          Evaluated
        </p>
      )}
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
      className="w-12 h-12 rounded-xl text-center font-display text-xl font-bold tabular-nums focus:outline-none transition-colors"
      style={{
        background: 'rgba(255,255,255,0.05)',
        border: '1px solid rgba(255,255,255,0.10)',
        color: 'var(--color-white)',
        caretColor: 'var(--color-emerald)',
      }}
    />
  )
})


