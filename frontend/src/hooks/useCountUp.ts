import { useEffect, useRef, useState } from 'react'

/**
 * Animates a number from its previous value to the new target using rAF.
 * Re-triggers smoothly whenever target increases — works perfectly with
 * live-streaming SSE results.
 */
export function useCountUp(target: number, duration = 600): number {
  const [display, setDisplay] = useState(0)
  const startRef = useRef(0)
  const startTimeRef = useRef<number | null>(null)
  const rafRef = useRef<number | null>(null)
  const prevTargetRef = useRef(0)

  useEffect(() => {
    if (target === prevTargetRef.current) return
    const from = display
    prevTargetRef.current = target
    startRef.current = from
    startTimeRef.current = null

    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)

    const animate = (timestamp: number) => {
      if (startTimeRef.current === null) startTimeRef.current = timestamp
      const elapsed = timestamp - startTimeRef.current
      const progress = Math.min(elapsed / duration, 1)
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3)
      const current = Math.round(from + (target - from) * eased)
      setDisplay(current)
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(animate)
      }
    }

    rafRef.current = requestAnimationFrame(animate)
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
  }, [target, duration])

  return display
}
