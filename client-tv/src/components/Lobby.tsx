import { useState } from 'react'
import { Lightbulb, Pencil, Sparkles } from 'lucide-react'
import { useGame } from '../context/GameContext'
import { useSocket } from '../context/SocketContext'
import { sounds } from '../lib/sound'
import { VOCABULARY_UNITS, type UnitKey } from '../types'

function parseWords(text: string) {
  return text
    .split(/[\n,;]+/)
    .map((word) => word.trim())
    .filter(Boolean)
}

export default function Lobby() {
  const { createRoom, error, clearError } = useGame()
  const { isConnected } = useSocket()
  const [selectedUnit, setSelectedUnit] = useState<UnitKey>('Unit 1')
  const [editing, setEditing] = useState(false)
  const [wordsText, setWordsText] = useState<string>(VOCABULARY_UNITS['Unit 1'].words.join('\n'))
  const [rounds, setRounds] = useState(5)
  const [hints, setHints] = useState(true)

  const words = parseWords(wordsText)
  const usableWords = editing ? words : [...VOCABULARY_UNITS[selectedUnit].words]
  const maxRounds = Math.max(1, Math.min(10, new Set(usableWords.map((w) => w.toLowerCase())).size))
  const effectiveRounds = Math.min(rounds, maxRounds)
  const tooFew = editing && new Set(words.map((w) => w.toLowerCase())).size < 2

  const pickUnit = (unitKey: UnitKey) => {
    setSelectedUnit(unitKey)
    setWordsText(VOCABULARY_UNITS[unitKey].words.join('\n'))
    clearError()
  }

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
              onClick={() => pickUnit(unitKey)}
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

      <section className="grid w-full max-w-5xl gap-4 rounded-3xl border border-slate-800 bg-slate-900 p-6 lg:grid-cols-2">
        <div className="flex flex-col gap-5">
          <div>
            <div className="mb-2 text-sm font-semibold uppercase tracking-widest text-slate-400">
              Rounds
            </div>
            <div className="flex flex-wrap gap-2">
              {[3, 4, 5, 6, 8, 10].map((n) => (
                <button
                  key={n}
                  onClick={() => setRounds(n)}
                  disabled={n > maxRounds}
                  className={`h-12 w-12 rounded-xl text-lg font-bold transition disabled:opacity-30 ${
                    effectiveRounds === n ? 'bg-indigo-500 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            <p className="mt-2 text-sm text-slate-500">
              Every round uses a different word. Voting happens at the end.
            </p>
          </div>

          <button
            onClick={() => setHints((value) => !value)}
            className={`flex items-center gap-3 rounded-xl border-2 px-4 py-3 text-left transition ${
              hints ? 'border-amber-400 bg-amber-400/10' : 'border-slate-700 bg-slate-800'
            }`}
          >
            <Lightbulb className={hints ? 'text-amber-400' : 'text-slate-500'} />
            <span>
              <span className="block font-semibold">Spanish hint at half-time</span>
              <span className="text-sm text-slate-400">{hints ? 'On' : 'Off'}</span>
            </span>
          </button>
        </div>

        <div>
          <button
            onClick={() => setEditing((value) => !value)}
            className="mb-2 flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-slate-400 hover:text-white"
          >
            <Pencil size={14} /> {editing ? 'Using custom words' : 'Edit words'}
          </button>
          {editing ? (
            <>
              <textarea
                value={wordsText}
                onChange={(event) => setWordsText(event.target.value)}
                rows={6}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-lg outline-none focus:border-indigo-500"
                placeholder="One word per line (or separated by commas)"
              />
              <p className={`mt-1 text-sm ${tooFew ? 'text-red-400' : 'text-slate-500'}`}>
                {words.length} words{tooFew ? ' — at least 2 are needed' : ''}
              </p>
            </>
          ) : (
            <p className="rounded-xl bg-slate-950 p-3 text-slate-300">
              {VOCABULARY_UNITS[selectedUnit].words.join(', ')}
            </p>
          )}
        </div>
      </section>

      <button
        onClick={() => {
          sounds.start()
          createRoom({
            unitKey: selectedUnit,
            words: editing ? words : [...VOCABULARY_UNITS[selectedUnit].words],
            rounds: effectiveRounds,
            hints,
          })
        }}
        disabled={!isConnected || tooFew}
        className="rounded-2xl bg-indigo-500 px-12 py-5 text-2xl font-bold text-white transition hover:bg-indigo-400 active:scale-[0.98] disabled:bg-slate-700 disabled:text-slate-500"
      >
        {isConnected ? 'Create Room' : 'Connecting…'}
      </button>

      {error && <p className="rounded-xl bg-red-500/15 px-5 py-3 text-red-300">{error}</p>}
    </main>
  )
}
