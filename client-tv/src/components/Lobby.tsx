import { useState } from 'react'
import { Sparkles } from 'lucide-react'
import { useGame } from '../context/GameContext'
import { useSocket } from '../context/SocketContext'
import { VOCABULARY_UNITS, type UnitKey } from '../types'

export default function Lobby() {
  const { createRoom, error, clearError } = useGame()
  const { isConnected } = useSocket()
  const [selectedUnit, setSelectedUnit] = useState<UnitKey>('Unit 1')

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 overflow-auto bg-slate-950 p-10 text-white">
      <div className="text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-indigo-500/15 px-4 py-2 text-sm font-semibold text-indigo-300">
          <Sparkles size={16} /> Classroom drawing party
        </div>
        <h1 className="text-6xl font-black tracking-tight">Gartic Phone</h1>
        <p className="mt-3 text-xl text-slate-400">Pick a vocabulary unit to start a room</p>
      </div>

      <section className="grid w-full max-w-5xl grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {(Object.keys(VOCABULARY_UNITS) as UnitKey[]).map((unitKey) => {
          const unit = VOCABULARY_UNITS[unitKey]
          const active = selectedUnit === unitKey
          return (
            <button
              key={unitKey}
              onClick={() => {
                setSelectedUnit(unitKey)
                clearError()
              }}
              className={`rounded-2xl border-2 p-6 text-left transition ${
                active
                  ? 'border-indigo-400 bg-indigo-500/20 shadow-lg shadow-indigo-900/40'
                  : 'border-slate-700 bg-slate-900 hover:border-slate-500'
              }`}
            >
              <div className="mb-2 text-2xl font-bold">{unitKey}</div>
              <div className="text-slate-300">{unit.name}</div>
              <div className="mt-4 text-sm text-slate-500">{unit.words.length} words</div>
            </button>
          )
        })}
      </section>

      <button
        onClick={() => createRoom(selectedUnit)}
        disabled={!isConnected}
        className="rounded-2xl bg-indigo-500 px-12 py-5 text-2xl font-bold text-white transition hover:bg-indigo-400 active:scale-[0.98] disabled:bg-slate-700 disabled:text-slate-500"
      >
        {isConnected ? 'Create Room' : 'Connecting…'}
      </button>

      {error && (
        <p className="rounded-xl bg-red-500/15 px-5 py-3 text-red-300">{error}</p>
      )}
    </main>
  )
}
