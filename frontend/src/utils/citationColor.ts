import type { AnyCitation, CaseResult, StatuteResult } from '../types/citation'

export type ReliabilityColor = 'green' | 'yellow' | 'red' | 'pending'

export function getCitationColor(cit: AnyCitation): ReliabilityColor {
  if (cit.status === 'pending') return 'pending'
  if (cit.status === 'not_found' || cit.status === 'error') return 'red'
  if (cit.status === 'unverified_web_fallback') return 'yellow'

  if (cit.citation_type === 'case') {
    const c = cit as CaseResult
    if (c.status === 'mismatch') return 'yellow'
    if (c.match_confidence === 'low') return 'yellow'
    return 'green'
  }

  // statute
  const s = cit as StatuteResult
  if (s.status === 'mismatch') return 'yellow'
  if (s.is_amended) return 'yellow'
  return 'green'
}

export function computeTrustScore(
  greenCount: number,
  yellowCount: number,
  total: number,
): number {
  if (total === 0) return 0
  return Math.round(((greenCount * 1.0 + yellowCount * 0.5) / total) * 100)
}

export function computeGrade(score: number): 'A' | 'B' | 'C' | 'D' | 'F' {
  if (score >= 90) return 'A'
  if (score >= 75) return 'B'
  if (score >= 50) return 'C'
  if (score >= 25) return 'D'
  return 'F'
}

export const COLOR_CLASSES: Record<ReliabilityColor, { bg: string; text: string; border: string; dot: string }> = {
  green: {
    bg: 'bg-green-50',
    text: 'text-green-700',
    border: 'border-green-400',
    dot: 'bg-green-500',
  },
  yellow: {
    bg: 'bg-yellow-50',
    text: 'text-yellow-700',
    border: 'border-yellow-400',
    dot: 'bg-yellow-500',
  },
  red: {
    bg: 'bg-red-50',
    text: 'text-red-700',
    border: 'border-red-400',
    dot: 'bg-red-500',
  },
  pending: {
    bg: 'bg-gray-50',
    text: 'text-gray-400',
    border: 'border-gray-300',
    dot: 'bg-gray-400',
  },
}

export const GRADE_COLOR: Record<string, string> = {
  A: 'text-green-600',
  B: 'text-green-500',
  C: 'text-yellow-600',
  D: 'text-orange-500',
  F: 'text-red-600',
}
