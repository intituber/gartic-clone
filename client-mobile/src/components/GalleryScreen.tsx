import { useState } from 'react'
import { ArrowRight, X } from 'lucide-react'
import { useGame } from '../context/GameContext'
import type { Drawing } from '../types'

export default function GalleryScreen() {
  const { drawings, playerId, room } = useGame()
  const [selected, setSelected] = useState<Drawing | null>(null)

  return (
    <main className="flex min-h-screen flex-col gap-5 p-4">
      <header className="text-center">
        <div className="text-sm uppercase tracking-widest text-indigo-400">Round {room?.currentRound}</div>
        <h1 className="text-3xl font-black">Gallery</h1>
        <p className="mt-1 text-sm text-slate-400">Tap a drawing to enlarge it</p>
      </header>

      {drawings.length === 0 ? (
        <p className="m-auto text-slate-500">No drawings were submitted this round.</p>
      ) : (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {drawings.map((drawing) => (
            <button
              key={drawing.playerId}
              onClick={() => setSelected(drawing)}
              className={`overflow-hidden rounded-2xl border-2 bg-slate-900 text-left ${
                drawing.playerId === playerId ? 'border-indigo-400' : 'border-slate-800'
              }`}
            >
              <div className="aspect-4/3 bg-white">
                <img src={drawing.image} alt={`${drawing.username}'s drawing`} className="h-full w-full object-contain" />
              </div>
              <div className="p-3">
                <div className="font-bold">
                  {drawing.username}
                  {drawing.playerId === playerId && (
                    <span className="ml-2 text-xs font-normal text-indigo-300">(you)</span>
                  )}
                </div>
                <div className="text-sm text-indigo-300">{drawing.word}</div>
              </div>
            </button>
          ))}
        </section>
      )}

      <div className="mt-auto flex items-center justify-center gap-2 rounded-2xl bg-slate-900 p-4 text-slate-400">
        <ArrowRight size={18} className="text-emerald-400" />
        Waiting for the host to start the next round…
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-slate-950/95 p-6" onClick={() => setSelected(null)}>
          <button
            className="absolute top-5 right-5 rounded-full bg-slate-800 p-3"
            onClick={() => setSelected(null)}
            aria-label="Close"
          >
            <X size={26} />
          </button>
          <img
            src={selected.image}
            alt={`${selected.username}'s drawing enlarged`}
            className="max-h-[70vh] max-w-full rounded-2xl bg-white object-contain"
            onClick={(event) => event.stopPropagation()}
          />
          <div className="text-xl font-bold">{selected.username}</div>
          <div className="text-indigo-300">{selected.word}</div>
        </div>
      )}
    </main>
  )
}
