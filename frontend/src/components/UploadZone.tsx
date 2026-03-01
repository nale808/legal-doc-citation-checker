import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { motion, AnimatePresence } from 'framer-motion'
import { clsx } from 'clsx'
import { uploadDocument } from '../api/uploadDocument'
import { useVerificationStore } from '../store/useVerificationStore'
import { Leaderboard } from './Leaderboard'

export function UploadZone() {
  const [droppedFile, setDroppedFile] = useState<File | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const initJob = useVerificationStore((s) => s.initJob)

  const onDrop = useCallback((accepted: File[]) => {
    const file = accepted[0]
    if (!file) return
    setError(null)
    setDroppedFile(file)
  }, [])

  const handleConfirm = useCallback(async () => {
    if (!droppedFile) return
    setIsUploading(true)
    try {
      const result = await uploadDocument(droppedFile)
      setSuccess(true)
      setTimeout(() => {
        initJob(result.job_id, result.filename, result.plain_text, result.citations)
      }, 400)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Upload failed')
      setIsUploading(false)
      setDroppedFile(null)
    }
  }, [droppedFile, initJob])

  const handleCancel = useCallback(() => {
    setDroppedFile(null)
    setError(null)
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    },
    maxFiles: 1,
    disabled: isUploading || !!droppedFile,
  })

  return (
    <div className="flex items-center justify-center h-full bg-gradient-to-b from-gray-50 to-white px-6">
      <div className="flex gap-8 items-start w-full max-w-4xl">

        {/* LEFT — uploader */}
        <motion.div
          className="flex-1 min-w-0"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
        >
          {/* Title centered above uploader */}
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-gray-900">Legal Doc Citation Checker</h1>
          </div>

          {/* Drop zone */}
          <motion.div
            {...getRootProps()}
            animate={isDragActive ? { scale: 1.03 } : { scale: 1.0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 20 }}
            className={clsx(
              'border-2 border-dashed rounded-2xl p-10 text-center transition-colors duration-200',
              success        ? 'border-green-400 bg-green-50' :
              droppedFile    ? 'border-blue-400 bg-blue-50 cursor-default' :
              isDragActive   ? 'border-blue-400 bg-blue-50 animate-pulse cursor-copy' :
              isUploading    ? 'border-blue-300 bg-blue-50 opacity-80 cursor-default' :
              'border-gray-300 hover:border-blue-300 hover:bg-blue-50/30 bg-white cursor-pointer',
            )}
          >
            <input {...getInputProps()} />

            <AnimatePresence mode="wait">
              {success ? (
                <motion.div
                  key="success"
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                >
                  <p className="text-sm font-semibold text-green-700">Document ready — starting analysis…</p>
                </motion.div>

              ) : isUploading ? (
                <motion.div key="uploading" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                    className="text-3xl mb-2 inline-block"
                  >
                    ⟳
                  </motion.div>
                  <p className="text-sm text-blue-600 font-medium">Reading document…</p>
                </motion.div>

              ) : droppedFile ? (
                <motion.div key="preview" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
                  <p className="text-sm font-semibold text-gray-800 truncate mb-1">{droppedFile.name}</p>
                  <p className="text-xs text-gray-400 mb-5">
                    {(droppedFile.size / 1024).toFixed(0)} KB
                  </p>
                  <div className="flex justify-center gap-3" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={handleCancel}
                      className="px-4 py-1.5 text-sm rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-100 transition-colors"
                    >
                      Remove
                    </button>
                    <motion.button
                      onClick={handleConfirm}
                      className="relative px-6 py-2 text-sm rounded-lg bg-blue-600 text-white font-semibold shadow-sm overflow-hidden"
                      whileHover={{ scale: 1.03, boxShadow: '0 4px 18px rgba(37,99,235,0.45)' }}
                      whileTap={{ scale: 0.97 }}
                    >
                      Start Checking
                      {/* Glare sweep */}
                      <motion.span
                        aria-hidden
                        className="pointer-events-none absolute inset-0"
                        style={{
                          background: 'linear-gradient(105deg, transparent 35%, rgba(255,255,255,0.45) 50%, transparent 65%)',
                          skewX: '-12deg',
                        }}
                        animate={{ x: ['-120%', '220%'] }}
                        transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 2.2, ease: 'easeInOut' }}
                      />
                    </motion.button>
                  </div>
                </motion.div>

              ) : isDragActive ? (
                <motion.div key="drag" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
                  <p className="text-sm text-blue-600 font-semibold">Release to load document</p>
                </motion.div>

              ) : (
                <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <p className="text-sm font-semibold text-gray-700">
                    Drag & drop a PDF or Word document
                  </p>
                  <p className="text-xs text-gray-400 mt-1">or click to browse</p>
                  <div className="flex justify-center gap-3 mt-4">
                    {['PDF', 'DOCX'].map((ext) => (
                      <span key={ext} className="text-xs bg-gray-100 text-gray-500 rounded px-2 py-0.5 font-mono">
                        .{ext.toLowerCase()}
                      </span>
                    ))}
                    <span className="text-xs text-gray-400">· Max 20MB</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Error */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3"
              >
                <p className="text-sm text-red-700">{error}</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Info note */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="mt-4 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3"
          >
            <p className="text-xs text-amber-700">
              <strong>Note:</strong> Scanned / image-only PDFs are not supported.
            </p>
          </motion.div>
        </motion.div>

        {/* RIGHT — leaderboard (standalone box) */}
        <motion.div
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.15, ease: 'easeOut' }}
          className="w-64 shrink-0 rounded-2xl border border-gray-200 bg-white shadow-sm px-4 py-4"
          style={{ minHeight: '300px' }}
        >
          <Leaderboard />
        </motion.div>

      </div>
    </div>
  )
}
