import { motion } from 'framer-motion'
import { useVerificationStore } from '../store/useVerificationStore'
import { StatusBadge } from './StatusBadge'
import { AnimatedDots } from './AnimatedDots'
import { getCitationColor, COLOR_CLASSES } from '../utils/citationColor'
import type { AnyCitation, CaseResult, StatuteResult } from '../types/citation'

function CaseCardBody({ cit }: { cit: CaseResult }) {
  const openCaseViewer = useVerificationStore((s) => s.openCaseViewer)
  const activeViewerId = useVerificationStore((s) => s.activeCaseViewerId)
  const isViewerOpen = activeViewerId === cit.id

  return (
    <div className="mt-2 space-y-1">
      {cit.case_name && (
        <p className="text-xs font-medium text-gray-700">{cit.case_name}</p>
      )}
      {cit.court && (
        <p className="text-xs text-gray-500">{cit.court.toUpperCase()} · {cit.decision_date}</p>
      )}
      {cit.analysis_note && (
        <p className="text-xs text-gray-600 italic">{cit.analysis_note}</p>
      )}
      {cit.source_note && (
        <p className="text-xs text-yellow-700">{cit.source_note}</p>
      )}
      <div className="flex gap-2 mt-2">
        {cit.courtlistener_url && (
          <a href={cit.courtlistener_url} target="_blank" rel="noopener noreferrer"
            className="text-xs text-blue-600 hover:underline">
            CourtListener →
          </a>
        )}
        {(cit.opinion_html || cit.web_fallback_results?.length) && (
          <button
            onClick={(e) => { e.stopPropagation(); openCaseViewer(isViewerOpen ? null : cit.id) }}
            className="text-xs text-blue-600 hover:underline"
          >
            {isViewerOpen ? 'Close Opinion' : 'View Opinion'}
          </button>
        )}
      </div>
    </div>
  )
}

function StatuteCardBody({ cit }: { cit: StatuteResult }) {
  return (
    <div className="mt-2 space-y-1">
      {cit.is_amended && (
        <p className="text-xs font-semibold text-yellow-700">⚠ Statute may have been amended</p>
      )}
      {cit.amendment_note && (
        <p className="text-xs text-yellow-600">{cit.amendment_note}</p>
      )}
      {cit.claimed_excerpt && (
        <div>
          <span className="text-xs font-medium text-gray-500">Document claims: </span>
          <span className="text-xs text-gray-700">"{cit.claimed_excerpt}"</span>
        </div>
      )}
      {cit.current_excerpt && (
        <div>
          <span className="text-xs font-medium text-gray-500">Current text: </span>
          <span className="text-xs text-gray-700">"{cit.current_excerpt}"</span>
        </div>
      )}
      {cit.source_note && (
        <p className="text-xs text-yellow-700">{cit.source_note}</p>
      )}
      {cit.web_fallback_results?.map((r, i) => (
        <div key={i}>
          <a href={r.url ?? '#'} target="_blank" rel="noopener noreferrer"
            className="text-xs text-blue-600 hover:underline">
            {r.title ?? r.url}
          </a>
          <p className="text-xs text-gray-500">{r.content.slice(0, 200)}</p>
        </div>
      ))}
      {cit.source_url && !cit.source_note && (
        <a href={cit.source_url} target="_blank" rel="noopener noreferrer"
          className="text-xs text-blue-600 hover:underline">
          Source →
        </a>
      )}
    </div>
  )
}

interface Props {
  cit: AnyCitation
}

export function CitationCard({ cit }: Props) {
  const selectCitation = useVerificationStore((s) => s.selectCitation)
  const selectedId = useVerificationStore((s) => s.selectedCitationId)
  const isSelected = selectedId === cit.id
  const color = getCitationColor(cit)
  const colorCls = COLOR_CLASSES[color]

  return (
    <motion.div
      id={`card-${cit.id}`}
      layout
      initial={{ opacity: 0, y: 10, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 320, damping: 26 }}
      onClick={() => selectCitation(isSelected ? null : cit.id)}
      className={`p-3 rounded-lg border cursor-pointer transition-colors ${
        isSelected
          ? `${colorCls.bg} ${colorCls.border} border`
          : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-mono text-gray-800 break-all">{cit.raw_text}</span>
        <div className="flex-shrink-0">
          <StatusBadge citation={cit} />
        </div>
      </div>
      <div className="mt-1 flex items-center gap-1.5">
        <span className="text-xs text-gray-400 capitalize">{cit.citation_type}</span>
        {cit.status === 'pending' && (
          <span className="text-xs text-gray-400 italic">
            — Verifying<AnimatedDots />
          </span>
        )}
      </div>
      {isSelected && (
        <div onClick={(e) => e.stopPropagation()}>
          {cit.citation_type === 'case'
            ? <CaseCardBody cit={cit as CaseResult} />
            : <StatuteCardBody cit={cit as StatuteResult} />
          }
        </div>
      )}
    </motion.div>
  )
}
