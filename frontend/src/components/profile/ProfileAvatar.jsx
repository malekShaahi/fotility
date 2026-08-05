import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { FiEdit3 } from 'react-icons/fi'
import { useAuth } from '@/context/AuthContext'
import { userAvatarUrl } from '@/services/user.service'
import AvatarUploadModal from '@/components/profile/AvatarUploadModal'

const SIZE_CLASSES = {
  sm: { box: 'h-9 w-9', text: 'text-xs', pen: 'h-3 w-3', penBox: 'h-5 w-5 -right-1 -bottom-1' },
  md: { box: 'h-14 w-14', text: 'text-lg', pen: 'h-4 w-4', penBox: 'h-7 w-7 -right-1.5 -bottom-1.5' },
  lg: { box: 'h-24 w-24', text: 'text-3xl', pen: 'h-4.5 w-4.5', penBox: 'h-9 w-9 -right-2 -bottom-2' },
}

const displayName = (user) => user?.name || user?.username || user?.email?.split('@')[0] || 'Fan'

export default function ProfileAvatar({ user, size = 'md', editable = true, className = '' }) {
  const { setUser } = useAuth()
  const [open, setOpen] = useState(false)
  const [failed, setFailed] = useState(false)
  const src = userAvatarUrl(user)
  const name = displayName(user)
  const initials = name.slice(0, 2).toUpperCase()
  const s = SIZE_CLASSES[size] || SIZE_CLASSES.md
  const showImage = src && !failed

  useEffect(() => setFailed(false), [src])

  return (
    <>
      <div className={`relative inline-block shrink-0 ${className}`}>
        <motion.div
          whileHover={editable ? { scale: 1.02 } : undefined}
          className={`${s.box} grid place-items-center overflow-hidden rounded-full font-display font-bold text-[#06070A] ring-1 ring-white/10`}
          style={showImage ? undefined : { background: 'linear-gradient(135deg,var(--color-emerald),var(--color-cyan))' }}
        >
          {showImage ? (
            <img src={src} alt={name} className="h-full w-full object-cover" onError={() => setFailed(true)} />
          ) : (
            <span className={s.text}>{initials}</span>
          )}
        </motion.div>
        {editable && (
          <motion.button
            type="button"
            aria-label={`Edit ${name}'s profile picture`}
            onClick={() => setOpen(true)}
            whileHover={{ scale: 1.12, rotate: -8 }}
            whileTap={{ scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 420, damping: 18 }}
            className={`absolute ${s.penBox} grid place-items-center rounded-full border border-white/20 text-[#06070A] shadow-lg shadow-black/40`}
            style={{ background: 'linear-gradient(135deg,var(--color-emerald),var(--color-cyan))' }}
          >
            <FiEdit3 className={s.pen} strokeWidth={2.5} />
          </motion.button>
        )}
      </div>
      {editable && <AvatarUploadModal open={open} onClose={() => setOpen(false)} />}
    </>
  )
}
