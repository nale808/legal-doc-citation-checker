import { useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useCountUp } from '../hooks/useCountUp'
import { GRADE_COLOR } from '../utils/citationColor'

const SIZE = 96
const STROKE = 8
const RADIUS = (SIZE - STROKE) / 2
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

function scoreToColor(score: number): string {
  if (score >= 75) return '#22c55e'  // green-500
  if (score >= 50) return '#eab308'  // yellow-500
  return '#ef4444'                   // red-500
}

interface Props {
  score: number
  grade: 'A' | 'B' | 'C' | 'D' | 'F' | null
}

export function TrustMeter({ score, grade }: Props) {
  const displayScore = useCountUp(score)
  const dashOffset = CIRCUMFERENCE - (displayScore / 100) * CIRCUMFERENCE
  const color = scoreToColor(score)
  const prevGrade = useRef<string | null>(null)

  const gradeChanged = grade !== null && grade !== prevGrade.current
  useEffect(() => {
    prevGrade.current = grade
  }, [grade])

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: SIZE, height: SIZE }}>
        {/* Track */}
        <svg width={SIZE} height={SIZE} className="rotate-[-90deg]">
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke="#e5e7eb"
            strokeWidth={STROKE}
          />
          {/* Animated fill */}
          <motion.circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke={color}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            animate={{ strokeDashoffset: dashOffset, stroke: color }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
          />
        </svg>
        {/* Center text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-bold tabular-nums leading-none" style={{ color }}>
            {displayScore}
          </span>
          <span className="text-xs text-gray-400 leading-none">%</span>
        </div>
      </div>

      {/* Grade letter */}
      <AnimatePresence mode="wait">
        {grade && (
          <motion.div
            key={grade}
            initial={gradeChanged ? { scale: 1.6, opacity: 0 } : { scale: 1, opacity: 1 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 15 }}
            className={`mt-1 text-2xl font-black leading-none ${GRADE_COLOR[grade] ?? 'text-gray-500'}`}
          >
            {grade}
          </motion.div>
        )}
      </AnimatePresence>
      <span className="text-xs text-gray-400 mt-0.5">Trust Score</span>
    </div>
  )
}
