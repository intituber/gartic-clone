import { useEffect, useState } from 'react'
import { ArrowRight, Download, Maximize2, Trophy, X } from 'lucide-react'
import { useGame } from '../context/GameContext'
import { downloadCollage, downloadUrl } from '../lib/download'
import type { Drawing } from '../types'

export default function GalleryScreen() {
  const { room, gallery, nextRound } = useGame()
  const [selected, setSelected] = useState<Drawing | null>(null)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelected(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (!room) return null
  const drawings = gallery?.drawings ?? []
  const isLast = room.currentRound >= room.totalRounds

  return (
    <main className="flex min-h-screen flex-col bg-slate-950 p-10 text-white">
      <header className="mb-8 flex items-center justify-between gap-4">
        <div>
          <div className="text-sm font-semibold uppercase tracking-widest text-indigo-400">
            Round {room.currentRound} / {room.totalRounds}
          </div>
          <h1 className="text-5xl font-black">
            Gallery <span className="text-indigo-300">· {drawings[0]?.word}</span>
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => downloadCollage(drawings, `round-${room.currentRound}.png`)}
            disabled={drawings.length === 0}
            className="flex items-center gap-2 rounded-2xl bg-slate-800 px-6 py-5 text-lg font-bold transition hover:bg-slate-700 disabled:opacity-40"
          >
            <Download size={22} /> Download
          </button>
          <button
            onClick={nextRound}
            className="flex items-center gap-3 rounded-2xl bg-emerald-500 px-8 py-5 text-xl font-black text-slate-950 transition hover:bg-emerald-400"
          >
            {isLast ? (
              <>
                <Trophy size={24} /> Final vote
              </>
            ) : (
              <>
                Next Round <ArrowRight size={24} />
              </>
            )}
          </button>
        </div>
      </header>

      {drawings.length === 0 ? (
        <div className="m-auto text-2xl text-slate-500">No drawings were submitted.</div>
      ) : (
        <section className="grid flex-1 grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {drawings.map((drawing) => (
            <button
              key={drawing.key}
              onClick={() => setSelected(drawing)}
              className="group relative aspect-4/3 overflow-hidden rounded-2xl border border-slate-800 bg-white transition hover:border-indigo-400"
            >
              <img src={drawing.image} alt={`${drawing.username}'s drawing`} className="h-full w-full object-contain" />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950 via-slate-950/80 to-transparent p-4 text-left">
                <div className="text-lg font-bold">{drawing.username}</div>
              </div>
              <Maximize2
                size={24}
                className="absolute top-3 right-3 text-slate-900/70 opacity-0 transition group-hover:opacity-100"
              />
            </button>
          ))}
        </section>
      )}

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 p-10"
          onClick={() => setSelected(null)}
        >
          <button
            className="absolute top-6 right-8 rounded-full bg-slate-800 p-3 hover:bg-slate-700"
            onClick={() => setSelected(null)}
            aria-label="Close"
          >
            <X size={32} />
          </button>
          <div className="flex max-h-full max-w-6xl flex-col items-center gap-4" onClick={(e) => e.stopPropagation()}>
            <img
              src={selected.image}
              alt={`${selected.username}'s drawing enlarged`}
              className="max-h-[70vh] max-w-full rounded-2xl bg-white object-contain"
            />
            <div className="text-2xl font-bold">{selected.username}</div>
            <button
              onClick={() => downloadUrl(selected.image, `${selected.username}-${selected.word}.jpg`)}
              className="flex items-center gap-2 rounded-xl bg-slate-800 px-5 py-3 font-semibold hover:bg-slate-700"
            >
              <Download size={18} /> Download
            </button>
          </div>
        </div>
      )}
    </main>
  )
}
