import { LoaderCircle, Users } from 'lucide-react'
import { useGame } from '../context/GameContext'

export default function WaitingScreen() {
  const { room, playerId } = useGame()

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 p-6 text-center">
      <LoaderCircle className="animate-spin text-indigo-400" size={48} />
      <h1 className="text-3xl font-bold">You're in!</h1>
      <div className="w-full max-w-sm rounded-3xl border border-slate-800 bg-slate-900 p-6">
        <div className="text-sm uppercase tracking-widest text-slate-500">Room</div>
        <div className="font-mono text-3xl font-black tracking-widest text-indigo-300">
          {room?.id}
        </div>
        <div className="mt-5 flex items-center justify-center gap-2 text-slate-300">
          <Users size={18} /> {room?.players.length} player{room?.players.length === 1 ? '' : 's'}
        </div>
        <div className="mt-3 text-sm text-slate-500">{room?.unitName}</div>
      </div>
      <p className="text-slate-400">Waiting for the host to press Play…</p>
      <p className="text-xs text-slate-600">
        Signed in as {room?.players.find((player) => player.id === playerId)?.username}
      </p>
    </main>
  )
}
