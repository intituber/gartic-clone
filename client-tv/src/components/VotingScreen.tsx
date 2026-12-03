import { useEffect, useRef, useState } from 'react'
import { SkipForward, Star } from 'lucide-react'
import { useGame } from '../context/GameContext'
import { sounds } from '../lib/sound'

export default function VotingScreen() {
  const { vote, skipVote } = useGame()
  const deadline = useRef(0)
  const [remaining, setRemaining] = useState(0)
  const lastVoted = useRef(0)

  useEffect(() => {
    if (vote) deadline.current = Date.now() + vote.endsIn
  }, [vote?.index])

  useEffect(() => {
    const interval = setInterval(() => {
      setRemaining(Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000)))
    }, 250)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    if (!vote) return
    if (vote.votedCount > lastVoted.current) sounds.vote()
    lastVoted.current = vote.votedCount
  }, [vote?.votedCount, vote?.index])

  if (!vote) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-3xl text-slate-400">
        Preparing the vote…
      </main>
    )
  }

  return (
    <main className="flex min-h-screen flex-col items-center gap-6 bg-slate-950 p-10 text-white">
      <div className="flex w-full max-w-5xl items-center justify-between">
        <div>
          <div className="text-sm font-semibold uppercase tracking-widest text-amber-400">Final vote</div>
          <div className="text-3xl font-black">
            Drawing {vote.index + 1} / {vote.total}
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-4xl font-black tabular-nums text-amber-400">{remaining}s</div>
            <div className="text-slate-400">
              {vote.votedCount} / {vote.eligibleCount} voted
            </div>
          </div>
          <button
            onClick={skipVote}
            aria-label="Skip"
            className="rounded-full bg-slate-800 p-3 text-slate-300 hover:bg-slate-700"
          >
            <SkipForward size={22} />
          </button>
        </div>
      </div>

      <div className="flex w-full max-w-4xl flex-1 items-center justify-center">
        <img
          key={vote.drawing.key}
          src={vote.drawing.image}
          alt="Drawing to vote"
          className="max-h-[65vh] max-w-full rounded-3xl bg-white object-contain shadow-2xl"
        />
      </div>

      <div className="text-center">
        <div className="text-5xl font-black uppercase">{vote.drawing.word}</div>
        <div className="mt-2 text-2xl text-slate-400">by {vote.drawing.username}</div>
      </div>

      <div className="flex items-center gap-2 text-lg text-slate-400">
        <Star size={20} className="text-amber-400" /> Vote 1–5 stars on your phone
      </div>
    </main>
  )
}
