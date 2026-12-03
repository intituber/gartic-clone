import { useEffect } from 'react'
import { Crown, Download, Plus, RotateCcw } from 'lucide-react'
import { useGame } from '../context/GameContext'
import { downloadCollage } from '../lib/download'
import { sounds } from '../lib/sound'

const PODIUM = [
  { place: 2, height: 'h-40', color: 'bg-slate-400' },
  { place: 1, height: 'h-56', color: 'bg-amber-400' },
  { place: 3, height: 'h-28', color: 'bg-orange-500' },
]

export default function ResultsScreen() {
  const { results, playAgain, reset } = useGame()

  useEffect(() => {
    if (results) sounds.fanfare()
  }, [results])

  if (!results) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-3xl text-slate-400">
        Counting votes…
      </main>
    )
  }

  const { ranking, best, all } = results

  return (
    <main className="flex min-h-screen flex-col items-center gap-10 bg-slate-950 p-10 text-white">
      <h1 className="text-6xl font-black">Results</h1>

      <section className="flex items-end justify-center gap-4">
        {PODIUM.map(({ place, height, color }) => {
          const entry = ranking[place - 1]
          if (!entry) return <div key={place} className="w-56" />
          return (
            <div key={place} className="flex w-56 flex-col items-center">
              {place === 1 && <Crown size={44} className="mb-1 text-amber-400" />}
              <div className="mb-2 max-w-full truncate text-2xl font-bold">{entry.username}</div>
              <div className="mb-2 text-lg text-slate-300">{entry.points} ★</div>
              <div className={`${height} ${color} flex w-full items-start justify-center rounded-t-2xl pt-3 text-5xl font-black text-slate-950`}>
                {place}
              </div>
            </div>
          )
        })}
      </section>

      <div className="grid w-full max-w-5xl gap-8 lg:grid-cols-2">
        <section className="rounded-3xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="mb-4 text-2xl font-bold">Ranking</h2>
          <ol className="flex flex-col gap-2">
            {ranking.map((entry, index) => (
              <li key={entry.playerId} className="flex items-center gap-4 rounded-xl bg-slate-800 px-4 py-3 text-xl">
                <span className="w-8 font-black text-slate-500">{index + 1}</span>
                <span className="flex-1 truncate font-semibold">{entry.username}</span>
                <span className="font-bold text-amber-300">{entry.points} ★</span>
              </li>
            ))}
          </ol>
        </section>

        {best && (
          <section className="rounded-3xl border border-slate-800 bg-slate-900 p-6">
            <h2 className="mb-4 text-2xl font-bold">Best drawing</h2>
            <img src={best.image} alt="Best drawing" className="w-full rounded-2xl bg-white object-contain" />
            <div className="mt-3 text-center">
              <div className="text-2xl font-bold uppercase">{best.word}</div>
              <div className="text-slate-400">
                by {best.username} · {best.average.toFixed(1)} ★ average
              </div>
            </div>
          </section>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4">
        <button
          onClick={() => downloadCollage(all, 'gartic-all-drawings.png')}
          className="flex items-center gap-2 rounded-2xl bg-slate-800 px-6 py-4 text-lg font-bold hover:bg-slate-700"
        >
          <Download size={20} /> Download all drawings
        </button>
        <button
          onClick={playAgain}
          className="flex items-center gap-2 rounded-2xl bg-emerald-500 px-6 py-4 text-lg font-black text-slate-950 hover:bg-emerald-400"
        >
          <RotateCcw size={20} /> Play again
        </button>
        <button
          onClick={reset}
          className="flex items-center gap-2 rounded-2xl bg-slate-800 px-6 py-4 text-lg font-bold hover:bg-slate-700"
        >
          <Plus size={20} /> New room
        </button>
      </div>
    </main>
  )
}
