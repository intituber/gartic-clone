import { Star } from 'lucide-react'
import { useGame } from '../context/GameContext'
import { sounds } from '../lib/sound'

export default function VotingScreen() {
  const { vote, myVote, castVote, playerId } = useGame()
  if (!vote) return null

  const mine = vote.drawing.playerId === playerId

  return (
    <main className="flex min-h-screen flex-col items-center gap-5 p-4">
      <header className="text-center">
        <div className="text-sm uppercase tracking-widest text-amber-400">Final vote</div>
        <div className="text-xl font-bold">
          {vote.index + 1} / {vote.total}
        </div>
      </header>

      <div className="aspect-square w-full max-w-md overflow-hidden rounded-3xl border-4 border-slate-800 bg-white shadow-xl">
        <img key={vote.drawing.key} src={vote.drawing.image} alt="Drawing to vote" className="h-full w-full object-contain" />
      </div>

      <div className="text-center">
        <div className="text-2xl font-black uppercase">{vote.drawing.word}</div>
        <div className="text-slate-400">by {vote.drawing.username}</div>
      </div>

      {mine ? (
        <p className="rounded-2xl bg-indigo-500/15 px-5 py-4 text-center text-indigo-300">
          This one is yours! Others are voting…
        </p>
      ) : myVote ? (
        <p className="rounded-2xl bg-emerald-500/15 px-5 py-4 text-center text-emerald-300">
          Vote sent: {'★'.repeat(myVote)} — waiting for the others…
        </p>
      ) : (
        <div className="flex gap-2">
          {[1, 2, 3, 4, 5].map((stars) => (
            <button
              key={stars}
              onClick={() => {
                sounds.vote()
                castVote(stars)
              }}
              aria-label={`${stars} stars`}
              className="flex h-16 w-16 flex-col items-center justify-center rounded-2xl bg-slate-800 active:scale-95 active:bg-amber-400 active:text-slate-950"
            >
              <Star size={26} className="text-amber-400" fill="currentColor" />
              <span className="text-sm font-bold">{stars}</span>
            </button>
          ))}
        </div>
      )}
    </main>
  )
}
