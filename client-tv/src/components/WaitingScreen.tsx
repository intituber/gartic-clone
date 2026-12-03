import { useEffect, useRef, useState } from 'react'
import { Check, Play, RotateCcw, Users } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { useGame } from '../context/GameContext'
import { sounds } from '../lib/sound'

export default function WaitingScreen() {
  const { room, joinUrl, startGame, reset, error } = useGame()
  const [copied, setCopied] = useState(false)
  const count = room?.players.length ?? 0
  const previous = useRef(0)

  useEffect(() => {
    if (count > previous.current) sounds.join()
    previous.current = count
  }, [count])

  if (!room) return null

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 p-10 text-white">
      <div className="grid w-full max-w-6xl grid-cols-1 items-center gap-12 lg:grid-cols-2">
        <section className="flex flex-col items-center rounded-3xl border border-slate-800 bg-slate-900 p-10">
          <h2 className="mb-2 text-2xl font-semibold text-slate-300">Scan to join</h2>
          <p className="mb-8 text-slate-500">Open the camera on your phone</p>
          <div className="rounded-3xl bg-white p-6 shadow-2xl">
            <QRCodeSVG value={joinUrl} size={300} level="M" />
          </div>
          <div className="mt-8 text-center">
            <div className="text-sm uppercase tracking-widest text-slate-500">Room code</div>
            <div className="font-mono text-6xl font-black tracking-[0.2em] text-indigo-400">
              {room.id}
            </div>
          </div>
          <button
            onClick={copyLink}
            className="mt-6 flex items-center gap-2 rounded-xl bg-slate-800 px-5 py-3 text-sm font-medium text-slate-200 transition hover:bg-slate-700"
          >
            {copied ? <Check size={16} className="text-emerald-400" /> : null}
            {copied ? 'Link copied' : 'Copy join link'}
          </button>
        </section>

        <section className="flex flex-col">
          <div className="mb-6 flex items-center gap-3">
            <Users className="text-indigo-400" size={32} />
            <h1 className="text-4xl font-bold">Players joined</h1>
            <span className="ml-auto rounded-full bg-indigo-500/20 px-4 py-1 text-2xl font-bold text-indigo-300">
              {room.players.length}
            </span>
          </div>

          <div className="flex min-h-64 flex-wrap content-start gap-3 rounded-3xl border border-slate-800 bg-slate-900 p-6">
            {room.players.length === 0 ? (
              <p className="m-auto text-xl text-slate-500">Waiting for players to join…</p>
            ) : (
              room.players.map((player) => (
                <div
                  key={player.id}
                  className={`rounded-2xl bg-slate-800 px-6 py-4 text-xl font-semibold ${
                    player.connected ? '' : 'opacity-40'
                  }`}
                >
                  {player.username}
                </div>
              ))
            )}
          </div>

          <div className="mt-6 rounded-2xl bg-slate-900 p-5 text-slate-400">
            <span className="font-semibold text-slate-200">Unit:</span> {room.unitName}
            <span className="ml-3 text-slate-500">· {room.totalRounds} rounds</span>
          </div>

          <button
            onClick={startGame}
            disabled={room.players.length === 0}
            className="mt-8 flex items-center justify-center gap-3 rounded-2xl bg-emerald-500 px-8 py-6 text-2xl font-black text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-500"
          >
            <Play fill="currentColor" size={28} /> Play
          </button>
          {error && <p className="mt-4 text-red-400">{error}</p>}

          <button
            onClick={reset}
            className="mt-4 flex items-center justify-center gap-2 text-sm text-slate-500 transition hover:text-slate-300"
          >
            <RotateCcw size={16} /> Create a different room
          </button>
        </section>
      </div>
    </main>
  )
}
