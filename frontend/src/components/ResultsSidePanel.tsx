import { AnimatePresence, motion } from 'framer-motion'
import { useVerificationStore } from '../store/useVerificationStore'
import { CitationCard } from './CitationCard'
import { CaseViewer } from './CaseViewer'
import { ScoreHeader } from './ScoreHeader'
import type { CaseResult } from '../types/citation'

export function ResultsSidePanel() {
  const citations = useVerificationStore((s) => s.citations)
  const citationOrder = useVerificationStore((s) => s.citationOrder)
  const activeCaseViewerId = useVerificationStore((s) => s.activeCaseViewerId)

  const allCitations = citationOrder.map((id) => citations[id]).filter(Boolean)
  const activeCaseCitation =
    activeCaseViewerId ? (citations[activeCaseViewerId] as CaseResult | undefined) : undefined

  return (
    <div className="flex flex-col h-full border-l border-gray-200 bg-gray-50">
      {/* Gamified score header */}
      <ScoreHeader />

      {/* Case Viewer (slides in when open) */}
      <AnimatePresence>
        {activeCaseCitation && (
          <motion.div
            key="case-viewer"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="flex-shrink-0 border-b bg-white overflow-hidden"
            style={{ maxHeight: '52%' }}
          >
            <div className="h-full overflow-y-auto">
              <CaseViewer citation={activeCaseCitation} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Citation card list */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {allCitations.length === 0 ? (
          <p className="text-xs text-gray-400 text-center py-8">
            No citations found in this document.
          </p>
        ) : (
          <AnimatePresence initial={false}>
            {allCitations.map((cit) => (
              <CitationCard key={cit.id} cit={cit} />
            ))}
          </AnimatePresence>
        )}
      </div>
    </div>
  )
}
