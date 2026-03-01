import { AnimatePresence, motion } from 'framer-motion'
import { useVerificationStore } from '../store/useVerificationStore'
import { TrustMeter } from './TrustMeter'
import { StatPill } from './StatPill'
import { AnimatedDots } from './AnimatedDots'
import { useCountUp } from '../hooks/useCountUp'
import { usePersistentCounter } from '../hooks/usePersistentCounter'

export function ScoreHeader() {
  const filename = useVerificationStore((s) => s.filename)
  const citationOrder = useVerificationStore((s) => s.citationOrder)
  const greenCount = useVerificationStore((s) => s.greenCount)
  const yellowCount = useVerificationStore((s) => s.yellowCount)
  const redCount = useVerificationStore((s) => s.redCount)
  const pendingCount = useVerificationStore((s) => s.pendingCount)
  const trustScore = useVerificationStore((s) => s.trustScore)
  const grade = useVerificationStore((s) => s.grade)
  const isDone = useVerificationStore((s) => s.isDone)
  const isStopped = useVerificationStore((s) => s.isStopped)
  const bestStreak = useVerificationStore((s) => s.bestStreak)
  const reset = useVerificationStore((s) => s.reset)
  const stopVerification = useVerificationStore((s) => s.stopVerification)
  const resumeVerification = useVerificationStore((s) => s.resumeVerification)

  const total = citationOrder.length
  const verified = total - pendingCount
  const displayVerified = useCountUp(verified)
  const displayTotal = useCountUp(total)
  const [lifetimeTotal] = usePersistentCounter()
  const displayLifetime = useCountUp(lifetimeTotal)

  const pct = total > 0 ? Math.round((verified / total) * 100) : 0
  const isRunning = !isDone && !isStopped && pendingCount > 0

  return (
    <div className="p-4 border-b bg-white space-y-3">
      {/* Filename + action buttons */}
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-gray-700 truncate max-w-[160px]" title={filename}>
          {filename}
        </p>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {/* Stop — visible while running */}
          {isRunning && (
            <button
              onClick={stopVerification}
              className="text-xs text-red-600 hover:text-red-700 border border-red-200 rounded px-2 py-0.5 hover:bg-red-50 transition-colors font-medium"
            >
              ⏹ Stop
            </button>
          )}

          {/* Continue — visible when stopped mid-way */}
          {isStopped && !isDone && (
            <button
              onClick={resumeVerification}
              className="text-xs text-blue-600 hover:text-blue-700 border border-blue-200 rounded px-2 py-0.5 hover:bg-blue-50 transition-colors font-medium"
            >
              ▶ Continue
            </button>
          )}

          {/* Home — always visible */}
          <button
            onClick={reset}
            className="text-xs text-gray-400 hover:text-gray-600 border border-gray-200 rounded px-2 py-0.5 hover:bg-gray-50 transition-colors"
          >
            ⌂ Home
          </button>
        </div>
      </div>

      {/* Trust meter + summary */}
      <div className="flex items-center gap-4">
        <TrustMeter score={trustScore} grade={grade} />
        <div className="flex-1 space-y-2">
          <div className="text-center">
            <span className="text-2xl font-black tabular-nums text-gray-800">{displayVerified}</span>
            <span className="text-sm text-gray-400 font-medium"> / {displayTotal}</span>
            <p className="text-xs text-gray-400 leading-none">citations verified</p>
          </div>

          <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
            <motion.div
              className="h-2 rounded-full"
              style={{
                background: trustScore >= 75
                  ? 'linear-gradient(90deg,#22c55e,#4ade80)'
                  : trustScore >= 50
                    ? 'linear-gradient(90deg,#eab308,#facc15)'
                    : 'linear-gradient(90deg,#ef4444,#f87171)',
                minWidth: pct > 0 ? '8px' : '0px',
              }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
            />
          </div>
        </div>
      </div>

      {/* Stat pills */}
      <div className="flex gap-2 flex-wrap">
        <StatPill color="green"   count={greenCount}  />
        <StatPill color="yellow"  count={yellowCount} />
        <StatPill color="red"     count={redCount}    />
        {pendingCount > 0 && (
          <StatPill color="pending" count={pendingCount} />
        )}
      </div>

      {/* Running status message */}
      <AnimatePresence>
        {isRunning && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="flex items-center justify-center gap-2 rounded-lg bg-blue-50 border border-blue-200 px-3 py-2"
          >
            <motion.span
              className="inline-block w-2 h-2 rounded-full bg-blue-500 flex-shrink-0"
              animate={{ scale: [1, 1.5, 1], opacity: [1, 0.5, 1] }}
              transition={{ duration: 1, repeat: Infinity, ease: 'easeInOut' }}
            />
            <span className="text-sm font-semibold text-blue-600">
              Checking citations<AnimatedDots />
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stopped banner */}
      <AnimatePresence>
        {isStopped && !isDone && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="rounded-lg px-3 py-2 text-xs font-semibold text-center bg-gray-50 text-gray-600 border border-gray-200"
          >
            Paused — {pendingCount} citation{pendingCount !== 1 ? 's' : ''} remaining
          </motion.div>
        )}
      </AnimatePresence>

      {/* Best streak badge */}
      <AnimatePresence>
        {bestStreak >= 5 && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex items-center gap-1.5 rounded-full bg-green-50 border border-green-200 px-3 py-1 w-fit"
          >
            <span>🔥</span>
            <span className="text-xs font-semibold text-green-700">
              {bestStreak}-citation streak!
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Done state */}
      <AnimatePresence>
        {isDone && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`rounded-lg px-3 py-2 text-xs font-semibold text-center ${
              trustScore >= 75
                ? 'bg-green-50 text-green-700 border border-green-200'
                : trustScore >= 50
                  ? 'bg-yellow-50 text-yellow-700 border border-yellow-200'
                  : 'bg-red-50 text-red-700 border border-red-200'
            }`}
          >
            Analysis Complete — {trustScore}% Trust Score
            {grade && ` · Grade ${grade}`}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lifetime counter */}
      {lifetimeTotal > 0 && (
        <div className="flex items-center gap-1.5 rounded-lg bg-gray-50 border border-gray-100 px-3 py-1.5">
          <span className="text-sm">📊</span>
          <span className="text-xs text-gray-500">
            <span className="font-bold text-gray-700 tabular-nums">{displayLifetime.toLocaleString()}</span>
            {' '}citations verified lifetime
          </span>
        </div>
      )}
    </div>
  )
}
