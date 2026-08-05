import { motion } from 'framer-motion'
import { FiUploadCloud } from 'react-icons/fi'

export default function UploadProgress({ progress }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="w-full"
    >
      <div className="mb-3 flex items-center justify-between text-sm">
        <span className="flex items-center gap-2 text-[var(--color-muted)]">
          <FiUploadCloud className="h-4 w-4 animate-pulse text-[var(--color-emerald)]" />
          Uploading your photo…
        </span>
        <span className="font-mono text-sm font-semibold text-[var(--color-emerald)]">{progress}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
        <motion.div
          className="h-full rounded-full"
          style={{ background: 'linear-gradient(90deg,var(--color-emerald),var(--color-cyan))' }}
          initial={{ width: '0%' }}
          animate={{ width: `${progress}%` }}
          transition={{ ease: 'easeOut', duration: 0.3 }}
        />
      </div>
    </motion.div>
  )
}
