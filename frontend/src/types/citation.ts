export type CitationStatus =
  | 'pending'
  | 'verified'
  | 'not_found'
  | 'mismatch'
  | 'error'
  | 'unverified_web_fallback'

export interface WebFallbackResult {
  title: string | null
  url: string | null
  content: string
}

export interface CitationRecord {
  id: string
  raw_text: string
  citation_type: 'case' | 'statute' | 'other'
  span_start: number
  span_end: number
  context_proposition: string
  status: CitationStatus
  source_note: string | null
}

export interface CaseResult extends CitationRecord {
  citation_type: 'case'
  case_name: string | null
  court: string | null
  decision_date: string | null
  courtlistener_url: string | null
  proposition_match: boolean | null
  match_confidence: 'high' | 'medium' | 'low' | null
  analysis_note: string | null
  relevant_excerpt: string | null
  opinion_html: string | null
  web_fallback_results: WebFallbackResult[] | null
}

export interface StatuteResult extends CitationRecord {
  citation_type: 'statute'
  statute_title: string | null
  is_amended: boolean | null
  amendment_note: string | null
  claimed_excerpt: string | null
  current_excerpt: string | null
  source_url: string | null
  confidence: 'high' | 'medium' | 'low' | null
  web_fallback_results: WebFallbackResult[] | null
}

export type AnyCitation = CaseResult | StatuteResult

export interface UploadResponse {
  job_id: string
  filename: string
  total_citations: number
  plain_text: string
  citations: AnyCitation[]
}
