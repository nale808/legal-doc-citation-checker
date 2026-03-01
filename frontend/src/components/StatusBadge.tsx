import { clsx } from 'clsx'
import type { AnyCitation, CitationStatus } from '../types/citation'
import { getCitationColor } from '../utils/citationColor'

const LABEL: Record<CitationStatus, string> = {
  pending: 'Pending',
  verified: 'Verified',
  not_found: 'Not Found',
  mismatch: 'Caution',
  error: 'Error',
  unverified_web_fallback: '⚠ Web Search',
}

interface Props {
  citation?: AnyCitation
  status?: CitationStatus
}

export function StatusBadge({ citation, status }: Props) {
  const rawStatus = citation?.status ?? status ?? 'pending'
  const color = citation ? getCitationColor(citation) : null

  const classes =
    color === 'green'   ? 'bg-green-100 text-green-700'
    : color === 'yellow' ? 'bg-yellow-100 text-yellow-700'
    : color === 'red'    ? 'bg-red-100 text-red-700'
    : 'bg-gray-100 text-gray-500'

  return (
    <span className={clsx('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium', classes)}>
      {LABEL[rawStatus] ?? rawStatus}
    </span>
  )
}
