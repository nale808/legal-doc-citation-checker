import { useEffect, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useUsername } from '../hooks/useUsername'
import { usePersistentCounter } from '../hooks/usePersistentCounter'
import { useCountUp } from '../hooks/useCountUp'
import { AnimatedDots } from './AnimatedDots'

interface LeaderboardEntry {
  rank: number
  username: string
  total: number
}

interface LeaderboardData {
  top10: LeaderboardEntry[]
  user: LeaderboardEntry | null
}

const RANK_ICONS: Record<number, string> = { 1: '🥇', 2: '🥈', 3: '🥉' }

function RankCell({ rank }: { rank: number }) {
  const icon = RANK_ICONS[rank]
  if (icon) return <span className="text-base">{icon}</span>
  return <span className="text-xs font-bold text-gray-400 tabular-nums w-5 text-center inline-block">#{rank}</span>
}

export function Leaderboard() {
  const [username, setUsername] = useUsername()
  const [inputValue, setInputValue] = useState(username)
  const [editing, setEditing] = useState(false)
  const [data, setData] = useState<LeaderboardData>({ top10: [], user: null })
  const [loading, setLoading] = useState(true)
  const [lifetimeTotal] = usePersistentCounter()
  const displayTotal = useCountUp(lifetimeTotal)

  const fetchLeaderboard = useCallback(() => {
    const stored = localStorage.getItem('citation_verifier_username') ?? ''
    fetch(`/api/leaderboard?username=${encodeURIComponent(stored)}`)
      .then((r) => r.json())
      .then((d: LeaderboardData) => {
        setData(d)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  useEffect(() => {
    fetchLeaderboard()
    const interval = setInterval(fetchLeaderboard, 15_000)
    return () => clearInterval(interval)
  }, [fetchLeaderboard])

  useEffect(() => {
    fetchLeaderboard()
  }, [username, fetchLeaderboard])

  const handleSetName = () => {
    const trimmed = inputValue.trim()
    if (!trimmed) return
    setUsername(trimmed)
    setEditing(false)
    fetchLeaderboard()
  }

  const isUserInTop10 = data.top10.some((e) => e.username === username)
  const showUserRow = data.user && !isUserInTop10

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-1.5">
          <span className="text-base">🏆</span>
          <h2 className="text-xs font-bold text-gray-800 tracking-wide uppercase">
            Leaderboard
          </h2>
        </div>
        <button
          onClick={fetchLeaderboard}
          className="text-gray-400 hover:text-gray-600 transition-colors text-sm"
          title="Refresh"
        >
          ↻
        </button>
      </div>

      {/* Username section */}
      <div className="mb-3">
        {editing || !username ? (
          <div className="flex gap-1">
            <input
              autoFocus
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSetName() }}
              placeholder="Your name…"
              className="flex-1 text-xs border border-gray-300 rounded-lg px-2 py-1 outline-none focus:border-blue-400"
              maxLength={20}
            />
            <button
              onClick={handleSetName}
              disabled={!inputValue.trim()}
              className="text-xs bg-blue-600 text-white px-2 py-1 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-40"
            >
              Set
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-gray-500">Playing as</span>
            <span className="text-xs font-semibold text-gray-800">{username}</span>
            <button
              onClick={() => { setInputValue(username); setEditing(true) }}
              className="text-[10px] text-blue-500 hover:text-blue-700 underline"
            >
              change
            </button>
          </div>
        )}
      </div>

      {/* Scoreboard */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {loading ? (
          <div className="text-center py-6 text-xs text-gray-400">
            Fetching scores<AnimatedDots />
          </div>
        ) : data.top10.length === 0 ? (
          <div className="text-center py-6">
            <p className="text-xs text-gray-500">No scores yet.</p>
            <p className="text-xs text-gray-400">Be the first!</p>
          </div>
        ) : (
          <div className="space-y-1">
            <AnimatePresence initial={false}>
              {data.top10.map((entry) => {
                const isMe = entry.username === username
                return (
                  <motion.div
                    key={entry.username}
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    layout
                    className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs ${
                      isMe
                        ? 'bg-blue-50 border border-blue-200'
                        : entry.rank <= 3
                        ? 'bg-amber-50'
                        : 'bg-gray-50'
                    }`}
                  >
                    <span className="w-6 flex justify-center shrink-0">
                      <RankCell rank={entry.rank} />
                    </span>
                    <span className={`flex-1 truncate font-medium ${isMe ? 'text-blue-700' : 'text-gray-700'}`}>
                      {entry.username}
                      {isMe && <span className="ml-1 text-[10px] text-blue-400">(you)</span>}
                    </span>
                    <span className={`tabular-nums font-bold ${isMe ? 'text-blue-700' : 'text-gray-700'}`}>
                      {entry.total.toLocaleString()}
                    </span>
                  </motion.div>
                )
              })}
            </AnimatePresence>

            {/* Divider + user's own entry if outside top 10 */}
            {showUserRow && data.user && (
              <>
                <div className="flex items-center gap-1 py-1">
                  <div className="flex-1 border-t border-dashed border-gray-300" />
                  <span className="text-[10px] text-gray-400">you</span>
                  <div className="flex-1 border-t border-dashed border-gray-300" />
                </div>
                <motion.div
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs bg-blue-50 border border-blue-200"
                >
                  <span className="w-6 flex justify-center shrink-0">
                    <RankCell rank={data.user.rank} />
                  </span>
                  <span className="flex-1 truncate font-medium text-blue-700">
                    {data.user.username}
                    <span className="ml-1 text-[10px] text-blue-400">(you)</span>
                  </span>
                  <span className="tabular-nums font-bold text-blue-700">
                    {data.user.total.toLocaleString()}
                  </span>
                </motion.div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Personal lifetime counter — below scoreboard */}
      {lifetimeTotal > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-3 shrink-0 rounded-xl bg-gray-50 border border-gray-200 px-3 py-2 text-center"
        >
          <p className="text-sm font-black text-gray-800 tabular-nums">
            {displayTotal.toLocaleString()}
          </p>
          <p className="text-[10px] text-gray-500">Your total citations verified</p>
        </motion.div>
      )}
    </div>
  )
}
