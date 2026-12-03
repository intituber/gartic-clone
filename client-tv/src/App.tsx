import { useEffect } from 'react'
import { LoaderCircle } from 'lucide-react'
import { GameProvider, useGame } from './context/GameContext'
import { SocketProvider, useSocket } from './context/SocketContext'
import Lobby from './components/Lobby'
import WaitingScreen from './components/WaitingScreen'
import DrawingScreen from './components/DrawingScreen'
import GalleryScreen from './components/GalleryScreen'
import VotingScreen from './components/VotingScreen'
import ResultsScreen from './components/ResultsScreen'
import MuteButton from './components/MuteButton'

function HostApp() {
  const { isConnected } = useSocket()
  const { room, error, clearError } = useGame()

  useEffect(() => {
    if (!error) return
    const timeout = setTimeout(clearError, 5000)
    return () => clearTimeout(timeout)
  }, [error, clearError])

  if (!isConnected) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-950 text-white">
        <LoaderCircle className="animate-spin text-indigo-400" size={48} />
        <p className="text-xl text-slate-400">Connecting to game server…</p>
      </div>
    )
  }

  return (
    <>
      {!room ? (
        <Lobby />
      ) : room.status === 'lobby' ? (
        <WaitingScreen />
      ) : room.status === 'drawing' ? (
        <DrawingScreen />
      ) : room.status === 'gallery' ? (
        <GalleryScreen />
      ) : room.status === 'voting' ? (
        <VotingScreen />
      ) : (
        <ResultsScreen />
      )}
      <MuteButton />

      {error && (
        <div className="fixed bottom-8 left-1/2 z-[60] -translate-x-1/2 rounded-xl bg-red-600 px-6 py-4 text-lg font-semibold text-white shadow-xl">
          {error}
        </div>
      )}
    </>
  )
}

export default function App() {
  return (
    <SocketProvider>
      <GameProvider>
        <HostApp />
      </GameProvider>
    </SocketProvider>
  )
}
