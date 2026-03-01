import { useEffect, useRef } from 'react'
import confetti from 'canvas-confetti'
import { useVerificationStore } from '../store/useVerificationStore'

export function ConfettiTrigger() {
  const isDone = useVerificationStore((s) => s.isDone)
  const trustScore = useVerificationStore((s) => s.trustScore)
  const prevDone = useRef(false)

  useEffect(() => {
    if (isDone && !prevDone.current) {
      prevDone.current = true

      if (trustScore >= 75) {
        // Green celebration burst
        confetti({
          particleCount: 130,
          spread: 70,
          origin: { y: 0.55 },
          colors: ['#22c55e', '#86efac', '#bbf7d0', '#ffffff', '#4ade80'],
        })
        // Second burst slightly delayed
        setTimeout(() => {
          confetti({
            particleCount: 60,
            spread: 50,
            origin: { x: 0.2, y: 0.6 },
            colors: ['#22c55e', '#86efac'],
          })
          confetti({
            particleCount: 60,
            spread: 50,
            origin: { x: 0.8, y: 0.6 },
            colors: ['#22c55e', '#86efac'],
          })
        }, 250)
      } else if (trustScore >= 50) {
        // Yellow moderate burst
        confetti({
          particleCount: 60,
          spread: 50,
          origin: { y: 0.6 },
          colors: ['#eab308', '#fef08a', '#fde047', '#ffffff'],
        })
      } else {
        // Low score — small cautious side bursts
        confetti({
          particleCount: 25,
          angle: 60,
          spread: 40,
          origin: { x: 0, y: 0.65 },
          colors: ['#f87171', '#fca5a5'],
        })
        confetti({
          particleCount: 25,
          angle: 120,
          spread: 40,
          origin: { x: 1, y: 0.65 },
          colors: ['#f87171', '#fca5a5'],
        })
      }
    }

    if (!isDone) prevDone.current = false
  }, [isDone, trustScore])

  return null
}
