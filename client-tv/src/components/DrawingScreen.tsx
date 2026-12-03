import { useEffect, useRef, useState } from 'react'
import { Check, Lightbulb, Timer } from 'lucide-react'
import { useGame } from '../context/GameContext'
import { sounds } from '../lib/sound'

export default function DrawingScreen() {
  const { room, live } = useGame()
  const deadline = useRef(0)
  const lastSecond = useRef(-1)
  const [remaining, setRemaining] = useState(room?.duration ?? 20)

  useEffect(() => {
    if (room) deadline.current = Date.now() + room.roundEndsIn
  }, [room])

  useEffect(() => {
    lastSecond.current = -1
    sounds.start()
  }, [room?.currentRound])

  useEffect(() => {
    const interval = setInterval(() => {
      const value = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000))
      setRemaining(value)
      if (value !== lastSecond.current) {
        if (value > 0 && value <= 5) sounds.tick()
        if (value === 0 && lastSecond.current > 0) sounds.buzzer()
        lastSecond.current = value
      }
    }, 250)
    return () => clearInterval(interval)
  }, [])

  if (!room) return null

  const urgent = remaining <= 5
  const players = room.players.filter((p) => room.participantCount === 0 || p.connected || room.submittedIds.includes(p.id))

  return (
    <main className="flex min-h-screen flex-col items-center gap-8 bg-slate-950 p-10 text-white">
      <div className="text-center">
        <div className="mb-2 text-xl font-semibold uppercase tracking-widest text-indigo-400">
          Round {room.currentRound} / {room.totalRounds}
        </div>
        <p className="text-2xl text-slate-400">Draw this word on your phone!</p>
        <h1 className="mt-2 text-9xl font-black uppercase tracking-tight">{room.currentWord}</h1>
        <div className="mt-4 flex h-12 items-center justify-center">
          {room.hint && (
            <div className="flex items-center gap-3 rounded-full bg-amber-400/15 px-6 py-2 text-2xl text-amber-300">
              <Lightbulb size={26} /> {room.hint.translation}
            </div>
          )}
        </div>
      </div>

      <div
        className={`flex items-center gap-6 rounded-3xl border px-12 py-6 transition ${
          urgent ? 'border-red-500 bg-red-500/10' : 'border-slate-800 bg-slate-900'
        }`}
      >
        <Timer className={urgent ? 'text-red-400' : 'text-amber-400'} size={48} />
        <div className={`text-7xl font-black tabular-nums ${urgent ? 'animate-pulse text-red-400' : 'text-amber-400'}`}>
          {remaining.toString().padStart(2, '0')}s
        </div>
        <div className="ml-6 text-xl text-slate-400">
          {room.submittedCount} / {room.participantCount} sent
        </div>
      </div>

      <section className="grid w-full max-w-6xl grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {players.map((player) => {
          const done = room.submittedIds.includes(player.id)
          return (
            <div
              key={player.id}
              className={`relative overflow-hidden rounded-2xl border-2 bg-slate-900 ${
                done ? 'border-emerald-500' : 'border-slate-800'
              }`}
            >
              <div className="flex aspect-square items-center justify-center bg-white">
                {live[player.id] ? (
                  <img src={live[player.id]} alt="" className="h-full w-full object-contain" />
                ) : (
                  <span className="text-slate-300">…</span>
                )}
              </div>
              <div className="flex items-center justify-between px-3 py-2">
                <span className="truncate font-semibold">{player.username}</span>
                {done && <Check size={20} className="text-emerald-400" />}
              </div>
            </div>
          )
        })}
      </section>
    </main>
  )
}
