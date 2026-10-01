import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { TriangleAlert, Check, Image, Trash2, CloudUpload, X } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { applyAvatarToUser, uploadProfileImage, userAvatarUrl, validateProfileImage } from '@/services/user.service'
import ImagePreview from '@/components/profile/ImagePreview'
import UploadProgress from '@/components/profile/UploadProgress'

const STEPS = { idle: 'idle', preview: 'preview', uploading: 'uploading', success: 'success' }

function SuccessState() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 20 }}
      className="flex flex-col items-center gap-3 py-6 text-center"
    >
      <motion.span
        initial={{ scale: 0, rotate: -20 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 16, delay: 0.1 }}
        className="grid h-16 w-16 place-items-center rounded-full text-[#06070A] shadow-lg shadow-emerald-500/25"
        style={{ background: 'linear-gradient(135deg,var(--color-emerald),var(--color-cyan))' }}
      >
        <Check className="h-8 w-8" strokeWidth={3} />
      </motion.span>
      <div>
        <p className="font-display text-lg font-semibold">Profile picture updated!</p>
        <p className="mt-1 text-sm text-[var(--color-muted)]">Your new photo is live everywhere.</p>
      </div>
    </motion.div>
  )
}

export default function AvatarUploadModal({ open, onClose }) {
  const { user, setUser } = useAuth()
  const { t } = useLanguage()
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [error, setError] = useState('')
  const [step, setStep] = useState(STEPS.idle)
  const [progress, setProgress] = useState(0)
  const [dragOver, setDragOver] = useState(false)
  const inputRef = useRef(null)
  const previewUrlRef = useRef('')
  const successTimerRef = useRef(null)
  const busy = step === STEPS.uploading
  const currentSrc = userAvatarUrl(user)

  const releasePreview = useCallback(() => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    previewUrlRef.current = ''
  }, [])

  const reset = useCallback(() => {
    releasePreview()
    if (successTimerRef.current) clearTimeout(successTimerRef.current)
    setFile(null)
    setPreview('')
    setError('')
    setProgress(0)
    setStep(STEPS.idle)
    setDragOver(false)
  }, [releasePreview])

  useEffect(() => { if (open) reset() }, [open, reset])
  useEffect(() => releasePreview, [releasePreview])

  useEffect(() => {
    if (!open) return undefined
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const close = (event) => { if (event.key === 'Escape' && !busy) onClose() }
    window.addEventListener('keydown', close)
    return () => { document.body.style.overflow = previous; window.removeEventListener('keydown', close) }
  }, [open, busy, onClose])

  const acceptFile = useCallback((candidate) => {
    if (!candidate) return
    const result = validateProfileImage(candidate)
    if (!result.ok) { setError(result.message); return }
    setError('')
    releasePreview()
    const url = URL.createObjectURL(candidate)
    previewUrlRef.current = url
    setFile(candidate)
    setPreview(url)
    setStep(STEPS.preview)
  }, [releasePreview])

  const handleDrop = useCallback((event) => {
    event.preventDefault()
    setDragOver(false)
    acceptFile(event.dataTransfer?.files?.[0])
  }, [acceptFile])

  const openPicker = () => inputRef.current?.click()

  const removeSelection = useCallback(() => {
    releasePreview()
    setFile(null)
    setPreview('')
    setError('')
    setProgress(0)
    setStep(STEPS.idle)
  }, [releasePreview])

  const handleUpload = async () => {
    if (!file || busy) return
    setError('')
    setProgress(0)
    setStep(STEPS.uploading)
    try {
      const response = await uploadProfileImage(file, setProgress)
      setUser(applyAvatarToUser(user, response))
      setStep(STEPS.success)
      successTimerRef.current = setTimeout(onClose, 1400)
    } catch (err) {
      setError(err.message || 'Upload failed. Please try again.')
      setStep(STEPS.preview)
      setProgress(0)
    }
  }

  const buttonClasses = {
    primary: 'inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-emerald)] px-4 py-2.5 text-sm font-semibold text-[#06070A] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60',
    secondary: 'inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-[var(--color-muted)] transition hover:bg-white/10 hover:text-[var(--color-white)]',
  }

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/65 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose() }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Update profile picture"
            className="glass my-auto w-full max-w-md rounded-3xl p-5 shadow-2xl sm:p-6"
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          >
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-semibold">Update profile picture</h2>
                <p className="mt-1 text-sm text-[var(--color-muted)]">
                  {step === STEPS.idle ? 'Upload a new photo for your account.' : 'Review your new photo before uploading.'}
                </p>
              </div>
              <button type="button" aria-label="Close dialog" onClick={onClose} disabled={busy} className="rounded-lg p-1.5 text-[var(--color-muted)] transition-colors hover:bg-white/10">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="min-h-[240px]">
              {step === STEPS.idle && (
                <motion.div
                  key="idle"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center gap-4"
                >
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label="Choose an image to upload"
                    onClick={openPicker}
                    onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openPicker() } }}
                    onDragOver={(event) => { event.preventDefault(); setDragOver(true) }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={handleDrop}
                    className={`group flex w-full flex-col items-center gap-3 rounded-2xl border-2 border-dashed px-6 py-10 text-center outline-none transition-all duration-300 ${
                      dragOver
                        ? 'scale-[1.01] border-[var(--color-emerald)] bg-[var(--color-primary-a8)]'
                        : 'border-white/15 bg-white/[.02] hover:border-[var(--color-primary-a40)] hover:bg-white/[.05]'
                    }`}
                  >
                    <motion.span
                      whileHover={{ y: -3 }}
                      className="grid h-14 w-14 place-items-center rounded-2xl bg-[var(--color-primary-a10)] text-[var(--color-emerald)] transition-transform duration-300 group-hover:scale-110"
                    >
                      {dragOver ? <CloudUpload className="h-7 w-7" /> : <Image className="h-7 w-7" />}
                    </motion.span>
                    <div>
                      <p className="font-display text-base font-semibold">
                        {dragOver ? t('avatar.dropHere') : t('avatar.dragAndDrop')}
                      </p>
                      <p className="mt-1 text-sm text-[var(--color-muted)]">
                        {t('avatar.orClickToBrowse', 'or')} <span className="font-medium text-[var(--color-emerald)] underline-offset-2 group-hover:underline">{t('avatar.clickToBrowse', 'click to browse')}</span>
                      </p>
                    </div>
                    <p className="text-xs text-[var(--color-muted-dim)]">{t('avatar.fileTypes', 'JPG, PNG or WEBP · up to 8MB')}</p>
                  </div>
                  <input
                    ref={inputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(event) => { acceptFile(event.target.files?.[0]); event.target.value = '' }}
                  />
                </motion.div>
              )}

              {step === STEPS.preview && (
                <motion.div
                  key="preview"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col gap-4"
                >
                  <ImagePreview currentSrc={currentSrc} newSrc={preview} fileName={file?.name} fileSize={file?.size} />
                  {error && (
                    <motion.p
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-start gap-2 rounded-xl bg-red-500/10 p-3 text-sm text-[var(--color-red)]"
                    >
                      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{error}</span>
                    </motion.p>
                  )}
                  <div className="flex flex-col-reverse gap-2 sm:flex-row">
                    <button type="button" onClick={removeSelection} className={`${buttonClasses.secondary} sm:flex-1`}>
                      <Trash2 className="h-4 w-4" /> Remove
                    </button>
                    <button type="button" onClick={handleUpload} className={buttonClasses.primary}>
                      <CloudUpload className="h-4 w-4" /> Upload photo
                    </button>
                  </div>
                </motion.div>
              )}

              {step === STEPS.uploading && (
                <motion.div
                  key="uploading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center gap-5 py-4"
                >
                  <div className="grid h-16 w-16 place-items-center overflow-hidden rounded-full ring-2 ring-[var(--color-emerald)]">
                    <img src={preview} alt="Upload preview" className="h-full w-full object-cover" />
                  </div>
                  <UploadProgress progress={progress} />
                </motion.div>
              )}

              {step === STEPS.success && <SuccessState />}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
