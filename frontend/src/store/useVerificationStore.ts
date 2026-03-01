import { create } from 'zustand'
import type { AnyCitation } from '../types/citation'
import { getCitationColor, computeTrustScore, computeGrade } from '../utils/citationColor'
import { incrementTotalVerified } from '../hooks/usePersistentCounter'

interface VerificationStore {
  jobId: string | null
  filename: string
  plainText: string
  citations: Record<string, AnyCitation>
  citationOrder: string[]
  selectedCitationId: string | null
  activeCaseViewerId: string | null
  isDone: boolean
  isStopped: boolean

  // Gamification
  greenCount: number
  yellowCount: number
  redCount: number
  pendingCount: number
  trustScore: number
  grade: 'A' | 'B' | 'C' | 'D' | 'F' | null
  streak: number
  bestStreak: number

  initJob: (jobId: string, filename: string, plainText: string, citations: AnyCitation[]) => void
  updateCitation: (result: AnyCitation) => void
  selectCitation: (id: string | null) => void
  openCaseViewer: (id: string | null) => void
  setDone: () => void
  stopVerification: () => void
  resumeVerification: () => void
  reset: () => void
}

function recomputeStats(
  citations: Record<string, AnyCitation>,
  prevStreak: number,
  prevBest: number,
  latestId: string,
) {
  let green = 0, yellow = 0, red = 0, pending = 0
  for (const cit of Object.values(citations)) {
    const color = getCitationColor(cit)
    if (color === 'green') green++
    else if (color === 'yellow') yellow++
    else if (color === 'red') red++
    else pending++
  }
  const verifiedTotal = green + yellow + red
  const trust = computeTrustScore(green, yellow, verifiedTotal)
  const grade = verifiedTotal > 0 ? computeGrade(trust) : null

  const latestColor = getCitationColor(citations[latestId])
  let streak = prevStreak
  let best = prevBest
  if (latestColor === 'green') {
    streak = prevStreak + 1
    best = Math.max(best, streak)
  } else if (latestColor !== 'pending') {
    streak = 0
  }

  return { green, yellow, red, pending, trust, grade, streak, best }
}

export const useVerificationStore = create<VerificationStore>((set) => ({
  jobId: null,
  filename: '',
  plainText: '',
  citations: {},
  citationOrder: [],
  selectedCitationId: null,
  activeCaseViewerId: null,
  isDone: false,
  isStopped: false,
  greenCount: 0,
  yellowCount: 0,
  redCount: 0,
  pendingCount: 0,
  trustScore: 0,
  grade: null,
  streak: 0,
  bestStreak: 0,

  initJob: (jobId, filename, plainText, citations) => {
    const map: Record<string, AnyCitation> = {}
    const order: string[] = []
    for (const c of citations) {
      map[c.id] = c
      order.push(c.id)
    }
    set({
      jobId, filename, plainText,
      citations: map, citationOrder: order,
      isDone: false, isStopped: false,
      greenCount: 0, yellowCount: 0, redCount: 0,
      pendingCount: citations.length,
      trustScore: 0, grade: null,
      streak: 0, bestStreak: 0,
    })
  },

  updateCitation: (result) =>
    set((state) => {
      const newCitations = { ...state.citations, [result.id]: result }
      const s = recomputeStats(newCitations, state.streak, state.bestStreak, result.id)
      return {
        citations: newCitations,
        greenCount: s.green,
        yellowCount: s.yellow,
        redCount: s.red,
        pendingCount: s.pending,
        trustScore: s.trust,
        grade: s.grade,
        streak: s.streak,
        bestStreak: s.best,
      }
    }),

  selectCitation: (id) => set({ selectedCitationId: id }),
  openCaseViewer: (id) => set({ activeCaseViewerId: id }),

  setDone: () =>
    set((state) => {
      const resolved = state.greenCount + state.yellowCount + state.redCount
      incrementTotalVerified(resolved)
      // Submit score to leaderboard
      const username = localStorage.getItem('citation_verifier_username')
      if (username && resolved > 0) {
        fetch('/api/leaderboard', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, count: resolved }),
        }).catch(() => {})
      }
      return { isDone: true, isStopped: false }
    }),

  stopVerification: () => set({ isStopped: true }),

  resumeVerification: () => set({ isStopped: false }),

  reset: () =>
    set({
      jobId: null, filename: '', plainText: '',
      citations: {}, citationOrder: [],
      selectedCitationId: null, activeCaseViewerId: null,
      isDone: false, isStopped: false,
      greenCount: 0, yellowCount: 0, redCount: 0, pendingCount: 0,
      trustScore: 0, grade: null, streak: 0, bestStreak: 0,
    }),
}))
