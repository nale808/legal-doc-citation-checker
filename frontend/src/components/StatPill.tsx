import { useEffect, useRef } from 'react'
import { motion, useAnimation } from 'framer-motion'
import { useCountUp } from '../hooks/useCountUp'
import type { ReliabilityColor } from '../utils/citationColor'

const PILL_STYLES: Record<ReliabilityColor, { pill: string; dot: string; label: string }> = {
  green:   { pill: 'bg-green-100 border border-green-200',  dot: 'bg-green-500',  label: 'Reliable' },
  yellow:  { pill: 'bg-yellow-100 border border-yellow-200', dot: 'bg-yellow-500', label: 'Caution'  },
  red:     { pill: 'bg-red-100 border border-red-200',      dot: 'bg-red-500',    label: 'Flag'     },
  pending: { pill: 'bg-gray-100 border border-gray-200',    dot: 'bg-gray-400',   label: 'Pending'  },
}

interface Props {
  color: ReliabilityColor
  count: number
}

export function StatPill({ color, count }: Props) {
  const styles = PILL_STYLES[color]
  const displayCount = useCountUp(count)
  const controls = useAnimation()
  const prevCount = useRef(count)

  useEffect(() => {
    if (count > prevCount.current) {
      controls.start({ scale: [1, 1.35, 1], transition: { duration: 0.2 } })
    }
    prevCount.current = count
  }, [count, controls])

  return (
    <div className={`flex items-center gap-1.5 rounded-full px-3 py-1 ${styles.pill}`}>
      <span className={`h-2 w-2 rounded-full flex-shrink-0 ${styles.dot}`} />
      <motion.span
        animate={controls}
        className="text-sm font-bold tabular-nums leading-none"
      >
        {displayCount}
      </motion.span>
      <span className="text-xs font-medium text-gray-600">{styles.label}</span>
    </div>
  )
}
