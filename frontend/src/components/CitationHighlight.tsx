import { clsx } from 'clsx'
import { motion } from 'framer-motion'
import { useVerificationStore } from '../store/useVerificationStore'
import { getCitationColor } from '../utils/citationColor'
import type { AnyCitation } from '../types/citation'

function getHighlightClass(cit: AnyCitation): string {
  const color = getCitationColor(cit)
  if (color === 'pending')
    return 'bg-gray-100 border-b-2 border-gray-300 cursor-default'
  if (color === 'green')
    return 'bg-green-100 border-b-2 border-green-500 cursor-pointer hover:bg-green-200'
  if (color === 'yellow')
    return 'bg-yellow-100 border-b-2 border-yellow-400 cursor-pointer hover:bg-yellow-200'
  // red
  return 'bg-red-100 border-b-2 border-red-500 cursor-pointer hover:bg-red-200'
}

interface Props {
  cit: AnyCitation
  text: string
}

export function CitationHighlight({ cit, text }: Props) {
  const selectCitation = useVerificationStore((s) => s.selectCitation)
  const selectedId = useVerificationStore((s) => s.selectedCitationId)
  const isSelected = selectedId === cit.id
  const isPending = cit.status === 'pending'

  return (
    <motion.span
      id={`cite-${cit.id}`}
      layout
      animate={
        !isPending
          ? { scale: [1, 1.06, 1] }
          : {}
      }
      transition={{ duration: 0.25, ease: 'easeOut' }}
      onClick={() => !isPending && selectCitation(isSelected ? null : cit.id)}
      className={clsx(
        'rounded px-0.5 transition-colors duration-300',
        getHighlightClass(cit),
        isSelected && 'ring-2 ring-blue-400',
      )}
      title={cit.raw_text}
    >
      {text}
    </motion.span>
  )
}
