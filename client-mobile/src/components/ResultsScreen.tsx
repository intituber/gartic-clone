import { useEffect } from 'react'
import { Crown } from 'lucide-react'
import { useGame } from '../context/GameContext'
import { sounds } from '../lib/sound'

export default function ResultsScreen() {
  const { results, playerId } = useGame()

  useEffect(() => {
    if (results) sounds.fanfare()
  }, [results])

  if (!results) return null
  const position = results.ranking.findIndex((entry) => entry.playerId === playerId) + 1

  return (
    <main className="flex min-h-screen flex-col gap-5 p-4">
      <header className="text-center">
        <h1 className="text-3xl font-black">Results</h1>
        {position > 0 && (
          <p className="mt-1 text-slate-400">
            You finished <span className="font-bold text-amber-300">#{position}</span>
          </p>
        )}
      </header>

      <ol className="flex flex-col gap-2">
        {results.ranking.map((entry, index) => (
          <li
            key={entry.playerId}
            className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${
              entry.playerId === playerId ? 'bg-indigo-500/20 ring-2 ring-indigo-400' : 'bg-slate-900'
            }`}
          >
            <span className="w-6 text-center font-black text-slate-500">
              {index === 0 ? <Crown size={20} className="text-amber-400" /> : index + 1}
            </span>
            <span className="flex-1 truncate font-semibold">{entry.username}</span>
            <span className="font-bold text-amber-300">{entry.points} ★</span>
          </li>
        ))}
      </ol>

      <p className="mt-auto text-center text-slate-500">Waiting for the host…</p>
    </main>
  )
}
