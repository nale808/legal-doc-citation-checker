import { useMemo } from 'react'
import { useVerificationStore } from '../store/useVerificationStore'
import { CitationHighlight } from './CitationHighlight'
import type { AnyCitation } from '../types/citation'
import { clsx } from 'clsx'

export function DocumentViewer() {
  const plainText = useVerificationStore((s) => s.plainText)
  const citations = useVerificationStore((s) => s.citations)
  const citationOrder = useVerificationStore((s) => s.citationOrder)

  const segments = useMemo(() => {
    const sorted: AnyCitation[] = citationOrder
      .map((id) => citations[id])
      .filter(Boolean)
      .sort((a, b) => a.span_start - b.span_start)

    const parts: React.ReactNode[] = []
    let cursor = 0

    for (const cit of sorted) {
      if (cit.span_start < cursor) continue // overlapping, skip
      if (cit.span_start > cursor) {
        parts.push(
          <span key={`text-${cursor}`} className="whitespace-pre-wrap">
            {plainText.slice(cursor, cit.span_start)}
          </span>,
        )
      }
      const citText = plainText.slice(cit.span_start, cit.span_end) || cit.raw_text
      parts.push(<CitationHighlight key={cit.id} cit={cit} text={citText} />)
      cursor = cit.span_end
    }

    if (cursor < plainText.length) {
      parts.push(
        <span key="text-end" className="whitespace-pre-wrap">
          {plainText.slice(cursor)}
        </span>,
      )
    }

    return parts
  }, [plainText, citations, citationOrder])

  const isDone = useVerificationStore((s) => s.isDone)

  return (
    <div className="h-full overflow-y-auto p-6 font-serif text-sm leading-relaxed text-gray-800">
      {segments}
    </div>
  )
}
