import { motion } from 'framer-motion'
import { useLanguage } from '@/context/LanguageContext'
import { User, Check } from 'lucide-react'
import { formatFileSize } from '@/services/user.service'

function PreviewTile({ label, src, name, highlight = false }) {
  const { t } = useLanguage()
  return (
    <figure className="flex flex-col items-center gap-2 text-center">
      <div
        className={`relative grid h-24 w-24 place-items-center overflow-hidden rounded-full ring-1 transition-colors sm:h-28 sm:w-28 ${
          highlight ? 'ring-2 ring-[var(--color-emerald)]' : 'ring-white/10'
        }`}
        style={{ background: 'linear-gradient(135deg,var(--color-emerald),var(--color-cyan))' }}
      >
        {src ? (
          <img src={src} alt={label} className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none' }} />
        ) : (
          <User className="h-9 w-9 text-[#06070A]" />
        )}
        {highlight && (
          <motion.span
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 20, delay: 0.15 }}
            className="absolute -bottom-1 -right-1 grid h-7 w-7 place-items-center rounded-full text-[#06070A] shadow-lg"
            style={{ background: 'linear-gradient(135deg,var(--color-emerald),var(--color-cyan))' }}
          >
            <Check className="h-4 w-4" />
          </motion.span>
        )}
      </div>
      <figcaption className="text-xs font-medium text-[var(--color-muted)]">{label}</figcaption>
    </figure>
  )
}

export default function ImagePreview({ currentSrc, newSrc, fileName, fileSize }) {
  const { t } = useLanguage()
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="flex flex-col items-center gap-4"
    >
      <div className="flex w-full items-center justify-center gap-6 sm:gap-10">
        <PreviewTile label={t('avatar.current')} src={currentSrc} name={t('avatar.currentPicture')} />
        <motion.div
          aria-hidden
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 320, damping: 24 }}
          className="text-[var(--color-muted-dim)]"
        >
          <Check className="h-4 w-4 rotate-90" />
        </motion.div>
        <PreviewTile label={t('avatar.newPhoto')} src={newSrc} name={t('avatar.newPicture')} highlight />
      </div>
      <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs text-[var(--color-muted)]">
        <span className="max-w-[180px] truncate font-medium text-[var(--color-white)]">{fileName}</span>
        <span aria-hidden className="text-[var(--color-muted-dim)]">·</span>
        <span>{formatFileSize(fileSize)}</span>
      </div>
    </motion.div>
  )
}
