interface Props {
  total: number
  done: number
  isDone: boolean
}

export function LoadingBar({ total, done, isDone }: Props) {
  if (total === 0) return null
  const pct = isDone ? 100 : Math.round((done / total) * 100)

  return (
    <div className="w-full bg-gray-200 rounded-full h-2">
      <div
        className="h-2 rounded-full bg-blue-500 transition-all duration-300"
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}
