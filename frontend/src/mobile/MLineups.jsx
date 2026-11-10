import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLanguage } from '@/context/LanguageContext'
import { getLocalizedName } from '@/utils/getLocalizedName'
import { sanitizeNumber } from '@/utils/formatters'
import { playerImageUrl } from '@/utils/images'
import { IUser } from './icons'

const key = (p) => p?.id ?? p?.playerId
const norm = (v) => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

/** { [playerId]: { y: yellowCount, r: hasRed } } for one side, matched by name against the lineup. */
function cardsFor(events, side, team) {
  const pool = [...(team?.startXI || []), ...(team?.subs || [])]
  const out = {}
  ;(events || []).forEach((e) => {
    if ((e?.type !== 'yellow' && e?.type !== 'red') || e.team !== side || !e.player) return
    const n = norm(e.player)
    const last = n.split(/\s+/).pop()
    const p = pool.find((x) => norm(x.fullName) === n)
      || pool.find((x) => norm(x.name) === n || norm(x.name) === last)
      || pool.find((x) => norm(x.fullName).endsWith(` ${last}`))
    const id = key(p)
    if (id == null) return
    const c = out[id] || (out[id] = { y: 0, r: false })
    if (e.type === 'red') c.r = true
    else c.y += 1
  })
  return out
}

function CardBadge({ card }) {
  if (!card || (!card.r && !card.y)) return null
  return (
    <span className="cd" aria-hidden="true">
      {card.y > 0 && !card.r ? <i className="y" /> : null}
      {card.y > 1 || (card.y > 0 && card.r) ? <i className="y" /> : null}
      {card.r ? <i className="r" /> : null}
    </span>
  )
}
const num = (v) => (v == null || v === '' ? null : (Number.isFinite(Number(v)) ? Number(v) : null))

/** FotMob-style rating colours: green ≥ 7, amber ≥ 6, red below. */
const ratingBg = (r) => (r >= 7 ? '#20c85a' : r >= 6 ? '#f5b942' : '#e94b4b')

/** Group starters into formation lines (GK first). Uses the formation-derived `row`, else position buckets. */
function buildRows(starters) {
  const arr = starters || []
  if (!arr.length) return []
  const usable = arr.every((p) => p?.row != null && Number.isFinite(Number(p.row)))
  let rows
  if (usable) {
    const max = Math.max(...arr.map((p) => Number(p.row)))
    rows = Array.from({ length: max + 1 }, () => [])
    arr.forEach((p) => rows[Number(p.row)].push(p))
  } else {
    const order = { GK: 0, DF: 1, RB: 1, CB: 1, LB: 1, MF: 2, CM: 2, AM: 2, DM: 2, FW: 3, RW: 3, LW: 3, ST: 3 }
    rows = [[], [], [], []]
    arr.forEach((p) => rows[order[p?.pos] ?? 2].push(p))
  }
  return rows.filter((r) => r.length).map((row) => {
    const hasX = row.some((p) => num(p?.x) != null)
    return hasX ? [...row].sort((a, b) => (num(a.x) ?? 0.5) - (num(b.x) ?? 0.5)) : [...row]
  })
}

/** Absolute % positions of every starter on the pitch. `top` = team plays from the top half. */
function layout(starters, top) {
  const rows = buildRows(starters)
  const n = rows.length
  const out = []
  rows.forEach((row, i) => {
    const t = n > 1 ? i / (n - 1) : 0
    // GK sits near the goal line, the last line stops short of the halfway line.
    const yHalf = 6 + t * 38
    const y = top ? yHalf : 100 - yHalf
    // A team attacking downwards sees its left/right mirrored.
    const ordered = top ? [...row].reverse() : row
    const count = ordered.length
    ordered.forEach((p, j) => {
      // 4+ players use the full width (13%..87%) so neighbours never touch.
      const x = count >= 4 ? 13 + (j * 74) / (count - 1) : ((j + 1) * 100) / (count + 1)
      out.push({ p, x, y })
    })
  })
  return out
}

function Face({ id, name }) {
  const [bad, setBad] = useState(!id)
  return (
    <span className="ph">
      {!bad ? (
        <img src={playerImageUrl(id)} alt="" width="34" height="34" loading="lazy" decoding="async" onError={() => setBad(true)} />
      ) : <IUser size={18} aria-label={name || ''} />}
    </span>
  )
}

function PitchPlayer({ item, ratings, subOut, away, card, onOpen }) {
  const { language } = useLanguage()
  const { p, x, y } = item
  const id = key(p)
  const r = sanitizeNumber(ratings.get(String(id)), null)
  const name = getLocalizedName({ name: p?.name, nameFa: p?.nameFa }, language)
  return (
    <button
      type="button"
      className={`m-pitch-p${away ? ' away' : ''}`}
      style={{ left: `${x}%`, top: `${y}%` }}
      disabled={!id}
      onClick={() => id && onOpen(id)}
      aria-label={name}
    >
      <Face id={id} name={name} />
      {r != null && r > 0 ? <span className="rt" style={{ background: ratingBg(r) }}>{r.toFixed(1)}</span> : null}
      <CardBadge card={card} />
      {subOut ? <span className="sb">↓{subOut}</span> : null}
      <span className="nm">{p?.num != null ? <i>{p.num}</i> : null}{name}</span>
    </button>
  )
}

function PitchLines() {
  const line = { fill: 'none', stroke: 'rgba(255,255,255,.4)', strokeWidth: 1.4, vectorEffect: 'non-scaling-stroke' }
  return (
    <svg className="lines" viewBox="0 0 100 200" preserveAspectRatio="none" aria-hidden="true">
      <rect x="2" y="2" width="96" height="196" {...line} />
      <line x1="2" y1="100" x2="98" y2="100" {...line} />
      <circle cx="50" cy="100" r="11" {...line} />
      <circle cx="50" cy="100" r="1" fill="rgba(255,255,255,.5)" />
      <rect x="22" y="2" width="56" height="32" {...line} />
      <rect x="37" y="2" width="26" height="12" {...line} />
      <path d="M40 34 A11 11 0 0 0 60 34" {...line} />
      <rect x="22" y="166" width="56" height="32" {...line} />
      <rect x="37" y="186" width="26" height="12" {...line} />
      <path d="M40 166 A11 11 0 0 1 60 166" {...line} />
    </svg>
  )
}

function Bench({ title, team, ratings, cards, onOpen }) {
  const { t, language } = useLanguage()
  const subs = team?.subs || []
  const used = team?.subsUsed || []
  if (!subs.length) return null
  const byIn = new Map(used.filter((s) => s?.in?.id != null).map((s) => [String(s.in.id), s]))
  const sorted = [...subs].sort((a, b) => Number(byIn.has(String(key(b)))) - Number(byIn.has(String(key(a)))) || (byIn.get(String(key(a)))?.sortMinute ?? 0) - (byIn.get(String(key(b)))?.sortMinute ?? 0))
  return (
    <div className="m-bench">
      <h3>{title} · {t('match.substitutes')}</h3>
      {sorted.map((p, i) => {
        const id = key(p)
        const ev = byIn.get(String(id))
        const r = sanitizeNumber(ratings.get(String(id)), null)
        return (
          <button key={id ?? i} type="button" className="m-bench-row" disabled={!id} onClick={() => id && onOpen(id)}>
            <Face id={id} name={p?.name} />
            <span className="n">{p?.num != null ? <small>{p.num}</small> : null}{getLocalizedName({ name: p?.fullName || p?.name, nameFa: p?.nameFa }, language)}</span>
            <CardBadge card={cards?.[id]} />
            {ev?.minute ? <span className="tag">▲ {ev.minute}</span> : null}
            {r != null && r > 0 ? <span className="tag" style={{ color: ratingBg(r) === '#f5b942' ? '#b9770e' : ratingBg(r) === '#e94b4b' ? '#e94b4b' : 'var(--m-green-ink)' }}>{r.toFixed(1)}</span> : null}
          </button>
        )
      })}
    </div>
  )
}

/**
 * Both starting XIs on ONE compact pitch (home on top, away at the bottom),
 * with FotMob player photos, ratings and substitution minutes. Tap → player page.
 */
export default function MLineups({ lineups, ratings, events, homeName, awayName }) {
  const navigate = useNavigate()
  const map = useMemo(() => new Map(Object.entries(ratings?.byId || {})), [ratings])
  const home = lineups?.home
  const away = lineups?.away
  const items = useMemo(() => [
    ...layout(home?.startXI, true).map((i) => ({ ...i, side: 'home' })),
    ...layout(away?.startXI, false).map((i) => ({ ...i, side: 'away' })),
  ], [home, away])
  const subOutOf = (team) => new Map((team?.subsUsed || []).filter((s) => s?.out?.id != null).map((s) => [String(s.out.id), s.minute]))
  const homeOut = useMemo(() => subOutOf(home), [home])
  const awayOut = useMemo(() => subOutOf(away), [away])
  const open = (id) => navigate(`/player/${id}`)
  const homeCards = useMemo(() => cardsFor(events, 'home', home), [events, home])
  const awayCards = useMemo(() => cardsFor(events, 'away', away), [events, away])

  return (
    <div className="m-pitch-card">
      <div className="m-pitch-teams">
        <span>{homeName} <em>{home?.formation || ''}</em></span>
        <span><em>{away?.formation || ''}</em> {awayName}</span>
      </div>
      <div className="m-pitch">
        <PitchLines />
        {items.map((it) => (
          <PitchPlayer
            key={`${it.side}-${key(it.p) ?? it.x + '-' + it.y}`}
            item={it}
            ratings={map}
            away={it.side === 'away'}
            subOut={(it.side === 'home' ? homeOut : awayOut).get(String(key(it.p)))}
            card={(it.side === 'home' ? homeCards : awayCards)[key(it.p)]}
            onOpen={open}
          />
        ))}
      </div>
      <Bench title={homeName} team={home} ratings={map} cards={homeCards} onOpen={open} />
      <Bench title={awayName} team={away} ratings={map} cards={awayCards} onOpen={open} />
    </div>
  )
}
