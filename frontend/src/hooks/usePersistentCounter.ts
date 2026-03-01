import { useState, useCallback, useEffect } from 'react'

const STORAGE_KEY = 'citation_verifier_total_verified'

function readTotal(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const val = raw ? parseInt(raw, 10) : 0
    return isNaN(val) ? 0 : val
  } catch {
    return 0
  }
}

const COUNTER_EVENT = 'citation-counter-update'

function writeTotal(n: number) {
  try {
    localStorage.setItem(STORAGE_KEY, String(n))
    // Notify same-tab listeners
    window.dispatchEvent(new CustomEvent(COUNTER_EVENT, { detail: n }))
  } catch {
    // storage unavailable
  }
}

/** Returns [totalVerified, addToTotal] */
export function usePersistentCounter(): [number, (n: number) => void] {
  const [total, setTotal] = useState<number>(readTotal)

  // Re-sync when store writes new total (same tab custom event or cross-tab storage)
  useEffect(() => {
    const onUpdate = () => setTotal(readTotal())
    window.addEventListener(COUNTER_EVENT, onUpdate)
    window.addEventListener('storage', onUpdate)
    return () => {
      window.removeEventListener(COUNTER_EVENT, onUpdate)
      window.removeEventListener('storage', onUpdate)
    }
  }, [])

  const addToTotal = useCallback((n: number) => {
    if (n <= 0) return
    setTotal((prev) => {
      const next = prev + n
      writeTotal(next)
      return next
    })
  }, [])

  return [total, addToTotal]
}

/** Read the current total without React state (for use outside components) */
export function getTotalVerified(): number {
  return readTotal()
}

/** Increment the persistent total — call this from the store on completion */
export function incrementTotalVerified(n: number) {
  if (n <= 0) return
  writeTotal(readTotal() + n)
}
