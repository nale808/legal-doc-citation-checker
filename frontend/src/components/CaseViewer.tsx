import { useEffect, useRef } from 'react'
import DOMPurify from 'dompurify'
import { useVerificationStore } from '../store/useVerificationStore'
import type { CaseResult } from '../types/citation'

interface Props {
  citation: CaseResult
}

export function CaseViewer({ citation }: Props) {
  const openCaseViewer = useVerificationStore((s) => s.openCaseViewer)
  const opinionRef = useRef<HTMLDivElement>(null)

  // Sanitize HTML from CourtListener
  const safeHtml = citation.opinion_html
    ? DOMPurify.sanitize(citation.opinion_html, { USE_PROFILES: { html: true } })
    : null

  // Scroll to and highlight relevant_excerpt in the opinion
  useEffect(() => {
    if (!opinionRef.current || !citation.relevant_excerpt) return
    const el = opinionRef.current
    const text = citation.relevant_excerpt.trim().slice(0, 120)
    if (!text) return

    // Simple text-search highlight using innerHTML replacement
    const existing = el.querySelector('.highlight-excerpt')
    if (existing) return // already highlighted

    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    let node: Node | null
    while ((node = walker.nextNode())) {
      const idx = node.textContent?.indexOf(text) ?? -1
      if (idx >= 0 && node.textContent) {
        const range = document.createRange()
        range.setStart(node, idx)
        range.setEnd(node, idx + text.length)
        const mark = document.createElement('mark')
        mark.className = 'highlight-excerpt'
        range.surroundContents(mark)
        mark.scrollIntoView({ behavior: 'smooth', block: 'center' })
        break
      }
    }
  }, [citation.relevant_excerpt, safeHtml])

  const propositionLabel =
    citation.proposition_match === true
      ? { text: 'Proposition Verified', color: 'text-green-700 bg-green-50' }
      : citation.proposition_match === false
        ? { text: 'Proposition Mismatch', color: 'text-orange-700 bg-orange-50' }
        : { text: 'Proposition Unverifiable', color: 'text-gray-600 bg-gray-50' }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-start justify-between p-4 border-b bg-white">
        <div>
          <h3 className="font-semibold text-gray-900 text-sm">
            {citation.case_name ?? citation.raw_text}
          </h3>
          <div className="flex gap-3 mt-1 text-xs text-gray-500">
            {citation.court && <span>{citation.court.toUpperCase()}</span>}
            {citation.decision_date && <span>{citation.decision_date}</span>}
            {citation.courtlistener_url && (
              <a
                href={citation.courtlistener_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline"
              >
                View on CourtListener →
              </a>
            )}
          </div>
        </div>
        <button
          onClick={() => openCaseViewer(null)}
          className="text-gray-400 hover:text-gray-600 text-lg leading-none"
        >
          ×
        </button>
      </div>

      {/* Proposition Analysis */}
      <div className={`px-4 py-3 border-b ${propositionLabel.color}`}>
        <div className="text-xs font-semibold mb-1">{propositionLabel.text}</div>
        {citation.analysis_note && (
          <p className="text-xs">{citation.analysis_note}</p>
        )}
        {citation.relevant_excerpt && (
          <blockquote className="mt-2 border-l-2 border-current pl-2 italic text-xs opacity-80">
            "{citation.relevant_excerpt.slice(0, 300)}"
          </blockquote>
        )}
      </div>

      {/* Opinion Text */}
      <div className="flex-1 overflow-y-auto p-4">
        {safeHtml ? (
          <>
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
              Full Opinion Text
            </h4>
            <div
              ref={opinionRef}
              className="opinion-html"
              dangerouslySetInnerHTML={{ __html: safeHtml }}
            />
          </>
        ) : citation.web_fallback_results?.length ? (
          <div>
            <p className="text-xs text-yellow-700 bg-yellow-50 rounded p-2 mb-3">
              {citation.source_note}
            </p>
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
              Web Search Results
            </h4>
            {citation.web_fallback_results.map((r, i) => (
              <div key={i} className="mb-3 border rounded p-2">
                <a
                  href={r.url ?? '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-blue-600 hover:underline"
                >
                  {r.title ?? r.url}
                </a>
                <p className="text-xs text-gray-600 mt-1">{r.content}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-gray-400">No opinion text available.</p>
        )}
      </div>
    </div>
  )
}
