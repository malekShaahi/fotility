import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

/* ========================================================================
   FotMob-inspired Market Value History Chart
   Pure SVG – smooth bezier line, gradient fill, club transfer markers,
   interactive crosshair + tooltip, responsive, handles missing data.
   ======================================================================== */

// ---------- helpers ----------
const readDate = (d) => {
  if (!d) return ''
  if (typeof d === 'string') return d
  if (d.$date) return d.$date
  if (d.utcTime?.$date) return d.utcTime.$date
  if (d.utcTime) return d.utcTime
  return ''
}

const formatMoney = (value, currency = 'EUR') => {
  if (value == null || !Number.isFinite(Number(value))) return '\u2014'
  const n = Number(value)
  const symbol = currency === 'EUR' ? '\u20ac' : currency === 'USD' ? '$' : currency === 'GBP' ? '\u00a3' : ''
  if (n >= 1_000_000) return `${symbol}${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${symbol}${(n / 1_000).toFixed(0)}k`
  return `${symbol}${n}`
}

const parseDate = (raw) => {
  const iso = readDate(raw)
  if (!iso) return null
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? null : d
}

const formatAxisDate = (d) => {
  if (!d) return ''
  return d.toLocaleDateString([], { month: 'short', year: '2-digit' })
}

const getSeason = (d) => {
  if (!d) return null
  const m = d.getMonth()
  const y = d.getFullYear()
  const startYear = m >= 6 ? y : y - 1
  const sy = String(startYear).slice(-2)
  const ey = String(startYear + 1).slice(-2)
  return `${sy}/${ey}`
}

const buildClubPeriods = (values) => {
  if (!values || values.length === 0) return []
  const periods = []
  let current = null
  for (const v of values) {
    const team = v?.teamName || '\u2014'
    if (!current || current.team !== team) {
      if (current) periods.push(current)
      current = { team, startIndex: periods.reduce((sum, p) => sum + p.count, 0), count: 0 }
    }
    current.count++
  }
  if (current) periods.push(current)
  return periods
}

const computeControlPoints = (points) => {
  if (points.length < 2) return { cp1x: [], cp1y: [], cp2x: [], cp2y: [] }
  const n = points.length
  const cp1x = new Array(n).fill(0)
  const cp1y = new Array(n).fill(0)
  const cp2x = new Array(n).fill(0)
  const cp2y = new Array(n).fill(0)

  for (let i = 0; i < n - 1; i++) {
    const p0 = points[Math.max(i - 1, 0)]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[Math.min(i + 2, n - 1)]

    const tension = 0.3
    cp1x[i] = p1.x + (p2.x - p0.x) * tension
    cp1y[i] = p1.y + (p2.y - p0.y) * tension
    cp2x[i] = p2.x - (p3.x - p1.x) * tension
    cp2y[i] = p2.y - (p3.y - p1.y) * tension
  }

  return { cp1x, cp1y, cp2x, cp2y }
}

const PADDING = { top: 28, right: 16, bottom: 52, left: 56 }
const CHART_HEIGHT = 260

export default function MarketValueChart({ values = [], careerEntries = [], accent = '#12e29a' }) {
  const containerRef = useRef(null)
  const svgRef = useRef(null)
  const [width, setWidth] = useState(600)
  const [hoveredIndex, setHoveredIndex] = useState(null)
  const [loaded, setLoaded] = useState(false)
  const [animProgress, setAnimProgress] = useState(0)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => {
      const w = entry?.contentRect?.width
      // Never allow a non-finite or collapsed width to reach the chart —
      // ResizeObserver can report a tiny/fractional width during initial
      // layout settling (fonts, reflow, refresh races).
      setWidth(Number.isFinite(w) ? Math.max(280, w) : 280)
    })
    ro.observe(el)
    // offsetWidth is an integer, but it can also be collapsed before the
    // container has laid out; guard it exactly like the ResizeObserver path.
    const w = el.offsetWidth
    setWidth(Number.isFinite(w) && w > 0 ? Math.max(280, w) : 600)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    if (values.length === 0) return
    const t = setTimeout(() => setLoaded(true), 80)
    return () => clearTimeout(t)
  }, [values.length])

  useEffect(() => {
    if (!loaded) return
    let raf
    const start = performance.now()
    const duration = 900
    const animate = (now) => {
      const elapsed = now - start
      const t = Math.min(elapsed / duration, 1)
      setAnimProgress(1 - Math.pow(1 - t, 3))
      if (t < 1) raf = requestAnimationFrame(animate)
    }
    raf = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(raf)
  }, [loaded])

  const parsedData = useMemo(() => {
    return values
      .map((v, i) => {
        const date = parseDate(v?.date)
        const value = Number(v?.value)
        return { ...v, date, value, originalIndex: i }
      })
      .filter((d) => d.date && Number.isFinite(d.value))
      .sort((a, b) => a.date - b.date)
  }, [values])

  const clubPeriods = useMemo(() => buildClubPeriods(parsedData), [parsedData])

  const transferDates = useMemo(() => {
    if (!careerEntries || careerEntries.length === 0) return []
    return careerEntries
      .map((e) => parseDate(e?.startDate))
      .filter(Boolean)
      .sort((a, b) => a - b)
  }, [careerEntries])

  const chartW = Math.max(0, width - PADDING.left - PADDING.right)
  const chartH = CHART_HEIGHT - PADDING.top - PADDING.bottom

  const minVal = Math.min(...parsedData.map((d) => d.value))
  const maxVal = Math.max(...parsedData.map((d) => d.value))
  const valRange = Number.isFinite(maxVal - minVal) && maxVal - minVal > 0 ? maxVal - minVal : 1
  const yPad = valRange * 0.12
  const yMin = Math.max(0, minVal - yPad)
  const yMax = maxVal + yPad
  const yRange = yMax - yMin

  const minDate = parsedData.length ? parsedData[0].date.getTime() : 0
  const maxDate = parsedData.length ? parsedData[parsedData.length - 1].date.getTime() : 0
  const dateRange = maxDate - minDate || 1

  const xScale = (d) => PADDING.left + ((d.getTime() - minDate) / dateRange) * chartW
  const yScale = (v) => PADDING.top + (1 - (v - yMin) / yRange) * chartH

  const points = parsedData.map((d) => ({ x: xScale(d.date), y: yScale(d.value) }))
  const { cp1x, cp1y, cp2x, cp2y } = computeControlPoints(points)

  const linePath = points
    .map((p, i) => {
      if (i === 0) return `M ${p.x.toFixed(2)},${p.y.toFixed(2)}`
      return `C ${cp1x[i - 1].toFixed(2)},${cp1y[i - 1].toFixed(2)} ${cp2x[i - 1].toFixed(2)},${cp2y[i - 1].toFixed(2)} ${p.x.toFixed(2)},${p.y.toFixed(2)}`
    })
    .join(' ')

  const areaPath =
    (points.length
      ? linePath +
        ` L ${points[points.length - 1].x.toFixed(2)},${(PADDING.top + chartH).toFixed(2)}` +
        ` L ${points[0].x.toFixed(2)},${(PADDING.top + chartH).toFixed(2)} Z`
      : '')

  const yTicks = useMemo(() => {
    const count = 5
    const step = yRange / (count - 1)
    return Array.from({ length: count }, (_, i) => Math.round(yMin + step * i))
  }, [yMin, yRange])

  const xLabels = useMemo(() => {
    const count = Math.max(3, Math.min(6, Math.floor(width / 120)))
    if (parsedData.length <= count + 1) {
      return parsedData.map((d) => ({ x: xScale(d.date), date: d.date }))
    }
    const step = Math.floor((parsedData.length - 1) / (count - 1))
    return Array.from({ length: count }, (_, i) => {
      const idx = Math.min(i * step, parsedData.length - 1)
      return { x: xScale(parsedData[idx].date), date: parsedData[idx].date }
    })
  }, [parsedData, width])

  const clipWidth = Math.max(0, chartW * animProgress)

  const hoveredData = hoveredIndex != null ? parsedData[hoveredIndex] : null

  const handleMouseMove = useCallback(
    (e) => {
      const svg = svgRef.current
      if (!svg) return
      const rect = svg.getBoundingClientRect()
      const mx = e.clientX - rect.left
      let closest = null
      let minDist = Infinity
      points.forEach((p, i) => {
        const dist = Math.abs(p.x - mx)
        if (dist < minDist) {
          minDist = dist
          closest = i
        }
      })
      setHoveredIndex(minDist < 40 ? closest : null)
    },
    [points]
  )

  const handleMouseLeave = useCallback(() => setHoveredIndex(null), [])

  const transferLines = useMemo(() => {
    return transferDates
      .filter((td) => td.getTime() >= minDate && td.getTime() <= maxDate)
      .map((td) => xScale(td))
  }, [transferDates, minDate, maxDate])

  const clubBands = useMemo(() => {
    const bands = []
    let offset = 0
    for (const period of clubPeriods) {
      const startIdx = offset
      const endIdx = offset + period.count - 1
      if (startIdx < parsedData.length && endIdx < parsedData.length) {
        bands.push({
          x: points[startIdx]?.x ?? PADDING.left,
          w: (points[endIdx]?.x ?? PADDING.left + chartW) - (points[startIdx]?.x ?? PADDING.left),
          team: period.team,
          isEven: bands.length % 2 === 0,
        })
      }
      offset += period.count
    }
    return bands
  }, [clubPeriods, parsedData.length, points])

  const tooltipX = hoveredIndex != null ? points[hoveredIndex]?.x : 0
  const tooltipY = hoveredIndex != null ? points[hoveredIndex]?.y : 0

  const tooltipPos = useMemo(() => {
    if (hoveredIndex == null) return { x: 0, y: 0, align: 'left' }
    const tx = tooltipX
    const ty = tooltipY
    const tooltipW = 180
    const tooltipH = 100
    const alignRight = tx + 12 + tooltipW > width - PADDING.right
    const align = alignRight ? 'right' : 'left'
    const x = align === 'right' ? tx - 12 - tooltipW : tx + 12
    const y = Math.max(PADDING.top, Math.min(ty - 10, PADDING.top + chartH - tooltipH))
    return { x, y, align }
  }, [hoveredIndex, tooltipX, tooltipY, width])

  if (parsedData.length < 2) {
    return (
      <div ref={containerRef} className="flex h-48 items-center justify-center rounded-2xl bg-white/[.02]">
        <p className="text-sm text-[var(--color-muted)]">
          {parsedData.length === 1 ? 'Not enough data points to display chart.' : 'No market value history available.'}
        </p>
      </div>
    )
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${CHART_HEIGHT}`}
        className="w-full select-none"
        style={{ height: CHART_HEIGHT, overflow: 'visible' }}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        role="img"
        aria-label="Market value history chart"
      >
        <defs>
          <linearGradient id="mv-gradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accent} stopOpacity={0.25} />
            <stop offset="80%" stopColor={accent} stopOpacity={0.03} />
            <stop offset="100%" stopColor={accent} stopOpacity={0} />
          </linearGradient>

          <filter id="mv-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <clipPath id="mv-clip">
            <rect x={PADDING.left} y={0} width={clipWidth} height={CHART_HEIGHT} />
          </clipPath>

          <radialGradient id="mv-dot-glow">
            <stop offset="0%" stopColor={accent} stopOpacity={0.4} />
            <stop offset="100%" stopColor={accent} stopOpacity={0} />
          </radialGradient>
        </defs>

        {clubBands.map((band, i) => (
          <rect
            key={`band-${i}`}
            x={band.x}
            y={PADDING.top}
            width={Math.max(0, band.w)}
            height={chartH}
            fill={band.isEven ? 'rgba(255,255,255,0.015)' : 'transparent'}
          />
        ))}

        {transferLines.map((x, i) => (
          <line
            key={`transfer-${i}`}
            x1={x}
            y1={PADDING.top}
            x2={x}
            y2={PADDING.top + chartH}
            stroke={accent}
            strokeWidth="1"
            strokeDasharray="4 4"
            opacity="0.25"
          />
        ))}

        {yTicks.map((val, i) => {
          const y = yScale(val)
          return (
            <g key={`ytick-${i}`}>
              <line
                x1={PADDING.left}
                y1={y}
                x2={PADDING.left + chartW}
                y2={y}
                stroke="rgba(255,255,255,0.04)"
                strokeWidth="1"
              />
              <text
                x={PADDING.left - 10}
                y={y + 3.5}
                textAnchor="end"
                fill="var(--color-muted-dim)"
                style={{ fontSize: '10px', fontFamily: 'var(--font-mono)' }}
              >
                {formatMoney(val)}
              </text>
            </g>
          )
        })}

        {xLabels.map((label, i) => (
          <text
            key={`xlabel-${i}`}
            x={label.x}
            y={CHART_HEIGHT - PADDING.bottom + 20}
            textAnchor="middle"
            fill="var(--color-muted-dim)"
            style={{ fontSize: '10px', fontFamily: 'var(--font-mono)' }}
          >
            {formatAxisDate(label.date)}
          </text>
        ))}

        {clubBands.map((band, i) => {
          const labelX = band.x + band.w / 2
          if (band.w < 50) return null
          return (
            <text
              key={`club-${i}`}
              x={labelX}
              y={CHART_HEIGHT - PADDING.bottom + 38}
              textAnchor="middle"
              fill={accent}
              opacity="0.6"
              style={{ fontSize: '9px', fontWeight: 600, fontFamily: 'var(--font-body)' }}
            >
              {band.team}
            </text>
          )
        })}

        <path d={areaPath} fill="url(#mv-gradient)" clipPath="url(#mv-clip)" />

        <path
          d={linePath}
          fill="none"
          stroke={accent}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#mv-glow)"
          clipPath="url(#mv-clip)"
          style={{ opacity: loaded ? 1 : 0, transition: 'opacity 0.3s' }}
        />

        {loaded && animProgress >= 0.95 &&
          points.map((p, i) => (
            <circle
              key={`dot-${i}`}
              cx={p.x}
              cy={p.y}
              r={hoveredIndex === i ? 5 : 3}
              fill={hoveredIndex === i ? accent : 'var(--color-surface)'}
              stroke={accent}
              strokeWidth={hoveredIndex === i ? 2.5 : 1.5}
              style={{
                transition: 'r 0.15s ease, fill 0.15s ease, stroke-width 0.15s ease',
                cursor: 'pointer',
              }}
              onMouseEnter={() => setHoveredIndex(i)}
            />
          ))}

        {hoveredIndex != null && (
          <g>
            <line
              x1={tooltipX}
              y1={PADDING.top}
              x2={tooltipX}
              y2={PADDING.top + chartH}
              stroke={accent}
              strokeWidth="1"
              strokeDasharray="3 3"
              opacity="0.35"
            />
            <line
              x1={PADDING.left}
              y1={tooltipY}
              x2={PADDING.left + chartW}
              y2={tooltipY}
              stroke={accent}
              strokeWidth="1"
              strokeDasharray="3 3"
              opacity="0.2"
            />
            <circle cx={tooltipX} cy={tooltipY} r="14" fill="url(#mv-dot-glow)" />
          </g>
        )}
      </svg>

      <AnimatePresence>
        {hoveredData && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.96 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="pointer-events-none absolute z-10"
            style={{ left: tooltipPos.x, top: tooltipPos.y, width: 180 }}
          >
            <div className="rounded-xl border border-white/10 bg-[var(--color-elevated)]/95 px-3 py-2.5 shadow-xl backdrop-blur-md">
              <p className="font-display text-base font-bold" style={{ color: accent }}>
                {formatMoney(hoveredData.value, hoveredData.currency)}
              </p>
              <p className="mt-0.5 text-xs text-[var(--color-muted)]">
                {hoveredData.date.toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
              <div className="mt-1.5 flex items-center gap-2">
                {hoveredData.teamName && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-white/5 px-1.5 py-0.5 text-[10px] font-medium">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: accent }} />
                    {hoveredData.teamName}
                  </span>
                )}
                {getSeason(hoveredData.date) && (
                  <span className="text-[10px] text-[var(--color-muted-dim)]">
                    {getSeason(hoveredData.date)}
                  </span>
                )}
              </div>
              {hoveredData.lowerBound != null && hoveredData.upperBound != null && (
                <p className="mt-1 text-[10px] text-[var(--color-muted-dim)]">
                  Range: {formatMoney(hoveredData.lowerBound, hoveredData.currency)} \u2013{' '}
                  {formatMoney(hoveredData.upperBound, hoveredData.currency)}
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
