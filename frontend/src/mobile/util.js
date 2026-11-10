import { toLocalISODate } from '@/utils/dateGroups'

const faDay = (opts) => new Intl.DateTimeFormat('fa-IR-u-ca-persian', opts)

/** Jalali "جمعه ۸ آبان" for fa; short English date otherwise. */
export function fmtDay(iso, language, opts) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  if (language === 'fa') return faDay(opts || { weekday: 'long', day: 'numeric', month: 'long' }).format(d)
  return d.toLocaleDateString('en-US', opts || { weekday: 'short', month: 'short', day: 'numeric' })
}

export function fmtTime(iso, language) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString(language === 'fa' ? 'fa-IR-u-nu-latn' : 'en-GB', { hour: '2-digit', minute: '2-digit', hour12: false })
}

/** Build a strip of local ISO dates around today. */
export function dateRange(before = 3, after = 10) {
  const out = []
  const base = new Date()
  for (let i = -before; i <= after; i += 1) {
    const d = new Date(base)
    d.setDate(d.getDate() + i)
    out.push(toLocalISODate(d))
  }
  return out
}

export function dayChip(iso, language) {
  const d = new Date(`${iso}T12:00:00`)
  if (language === 'fa') {
    return {
      wd: new Intl.DateTimeFormat('fa-IR-u-ca-persian', { weekday: 'short' }).format(d),
      dn: new Intl.DateTimeFormat('fa-IR-u-ca-persian', { day: 'numeric' }).format(d),
    }
  }
  return { wd: d.toLocaleDateString('en-US', { weekday: 'short' }), dn: String(d.getDate()) }
}

export const isFinished = (m) => m?.status === 'FT'
export const isUpcoming = (m) => m?.status === 'UPCOMING'
export const hasMinute = (m) => /\d/.test(m?.minute || '')
