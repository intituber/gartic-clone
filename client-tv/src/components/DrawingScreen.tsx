import { useEffect, useState } from 'react'
import { PencilLine, Timer } from 'lucide-react'
import { useGame } from '../context/GameContext'

export default function DrawingScreen() {
  const { room } = useGame()
  const [remaining, setRemaining] = useState(room?.duration ?? 20)

  useEffect(() => {
    if (!room) return
    setRemaining(room.duration)
    const interval = setInterval(() => {
      setRemaining((value) => Math.max(0, value - 1))
    }, 1000)
    return () => clearInterval(interval)
  }, [room?.currentRound, room?.duration, room])

  if (!room) return null

  const progress = room.players.length
    ? Math.round((room.submittedCount / room.players.length) * 100)
    : 0

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-10 bg-slate-950 p-10 text-white">
      <div className="text-center">
        <div className="mb-3 text-xl font-semibold uppercase tracking-widest text-indigo-400">
          Round {room.currentRound}
        </div>
        <p className="text-2xl text-slate-400">Draw this word on your phone!</p>
        <h1 className="mt-4 text-9xl font-black uppercase tracking-tight text-white">
          {room.currentWord}
        </h1>
      </div>

      <div className="flex items-center gap-6 rounded-3xl border border-slate-800 bg-slate-900 px-12 py-8">
        <Timer className="text-amber-400" size={56} />
        <div className="text-7xl font-black tabular-nums text-amber-400">
          {remaining.toString().padStart(2, '0')}s
        </div>
      </div>

      <div className="w-full max-w-2xl">
        <div className="mb-3 flex items-center justify-between text-lg text-slate-300">
          <span className="flex items-center gap-2">
            <PencilLine size={20} /> Submissions
          </span>
          <span className="font-bold">
            {room.submittedCount} / {room.players.length}
          </span>
        </div>
        <div className="h-5 overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-indigo-500 transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </main>
  )
}
