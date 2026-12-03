import { useEffect, useState } from 'react'
import { LoaderCircle, QrCode, Users } from 'lucide-react'
import { useGame } from '../context/GameContext'
import { sounds } from '../lib/sound'
import { useSocket } from '../context/SocketContext'

export default function JoinScreen() {
  const { joinRoom, error } = useGame()
  const { isConnected } = useSocket()
  const [roomCode, setRoomCode] = useState(() => {
    return new URLSearchParams(window.location.search).get('room')?.toUpperCase() || ''
  })
  const [username, setUsername] = useState(() => localStorage.getItem('gartic-name') || '')

  useEffect(() => {
    const room = new URLSearchParams(window.location.search).get('room')
    if (room) setRoomCode(room.toUpperCase())
  }, [])

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const code = roomCode.trim().toUpperCase()
    const name = username.trim()
    if (!code || !name) return
    localStorage.setItem('gartic-name', name)
    sounds.join()
    joinRoom(code, name)
  }

  return (
    <main className="flex min-h-screen flex-col justify-center gap-8 p-6">
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-500/20 text-indigo-300">
          <QrCode size={34} />
        </div>
        <h1 className="text-4xl font-black tracking-tight">Gartic Phone</h1>
        <p className="mt-2 text-slate-400">Scan the TV's QR code or enter the room code</p>
      </div>

      <form onSubmit={submit} className="flex flex-col gap-5 rounded-3xl border border-slate-800 bg-slate-900 p-6">
        <label className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-slate-300">Room code</span>
          <input
            value={roomCode}
            onChange={(event) => setRoomCode(event.target.value.toUpperCase())}
            placeholder="ABCD1234"
            autoCapitalize="characters"
            autoCorrect="off"
            className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-5 py-4 text-center font-mono text-2xl font-bold tracking-widest text-indigo-300 outline-none focus:border-indigo-500"
          />
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-slate-300">Your name</span>
          <input
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder="e.g. Sofía"
            maxLength={24}
            className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-5 py-4 text-xl outline-none focus:border-indigo-500"
          />
        </label>

        <button
          type="submit"
          disabled={!isConnected || !roomCode.trim() || !username.trim()}
          className="flex items-center justify-center gap-2 rounded-2xl bg-indigo-500 px-6 py-5 text-xl font-bold transition hover:bg-indigo-400 disabled:bg-slate-700 disabled:text-slate-500"
        >
          {isConnected ? <Users size={22} /> : <LoaderCircle className="animate-spin" size={22} />}
          {isConnected ? 'Join room' : 'Connecting…'}
        </button>

        {error && <p className="text-center text-red-400">{error}</p>}
      </form>
    </main>
  )
}
