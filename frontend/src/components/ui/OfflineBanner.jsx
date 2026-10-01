import { useEffect, useState } from 'react'
import { WifiOff } from 'lucide-react'
import { useLanguage } from '@/context/LanguageContext'

/** Tells people why nothing is updating, instead of leaving stale scores looking "live". */
export default function OfflineBanner() {
  const { t } = useLanguage()
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine))

  useEffect(() => {
    const up = () => setOnline(true)
    const down = () => setOnline(false)
    window.addEventListener('online', up)
    window.addEventListener('offline', down)
    return () => {
      window.removeEventListener('online', up)
      window.removeEventListener('offline', down)
    }
  }, [])

  if (online) return null
  return (
    <div
      role="status"
      className="ux-slide-up fixed inset-x-0 top-0 z-[80] flex items-center justify-center gap-2 bg-[var(--color-amber)] px-4 text-center text-sm font-semibold text-[#06070A]"
      style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 0.4rem)', paddingBottom: '0.4rem' }}
    >
      <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
      {t('offline.banner')}
    </div>
  )
}
