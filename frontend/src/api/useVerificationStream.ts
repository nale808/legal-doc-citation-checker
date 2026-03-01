import { useEffect } from 'react'
import { useVerificationStore } from '../store/useVerificationStore'
import type { AnyCitation } from '../types/citation'

export function useVerificationStream(jobId: string | null) {
  const updateCitation = useVerificationStore((s) => s.updateCitation)
  const setDone = useVerificationStore((s) => s.setDone)
  const isStopped = useVerificationStore((s) => s.isStopped)

  useEffect(() => {
    if (!jobId || isStopped) return

    const es = new EventSource(`/api/verify/${jobId}`)

    es.addEventListener('citation_result', (e: MessageEvent) => {
      const result: AnyCitation = JSON.parse(e.data)
      updateCitation(result)
    })

    es.addEventListener('done', () => {
      setDone()
      es.close()
    })

    es.addEventListener('error', () => {
      es.close()
      // Fallback: snapshot poll
      fetch(`/api/jobs/${jobId}`)
        .then((r) => r.json())
        .then((data) => {
          if (data.citations) {
            for (const cit of data.citations) {
              if (cit.status !== 'pending') updateCitation(cit)
            }
          }
          setDone()
        })
        .catch(() => {})
    })

    return () => es.close()
  }, [jobId, isStopped, updateCitation, setDone])
}
