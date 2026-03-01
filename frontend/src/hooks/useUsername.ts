import { useState, useEffect } from 'react'

const STORAGE_KEY = 'citation_verifier_username'

export function useUsername(): [string, (name: string) => void] {
  const [username, setUsernameState] = useState<string>(() => {
    return localStorage.getItem(STORAGE_KEY) ?? ''
  })

  const setUsername = (name: string) => {
    const trimmed = name.trim()
    localStorage.setItem(STORAGE_KEY, trimmed)
    setUsernameState(trimmed)
  }

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        setUsernameState(e.newValue ?? '')
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  return [username, setUsername]
}
