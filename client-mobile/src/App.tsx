import { useEffect } from 'react'
import { LoaderCircle } from 'lucide-react'
import { GameProvider, useGame } from './context/GameContext'
import { SocketProvider, useSocket } from './context/SocketContext'
import JoinScreen from './components/JoinScreen'
import WaitingScreen from './components/WaitingScreen'
import DrawingScreen from './components/DrawingScreen'
import GalleryScreen from './components/GalleryScreen'
import VotingScreen from './components/VotingScreen'
import ResultsScreen from './components/ResultsScreen'
import MuteButton from './components/MuteButton'

function MobileApp() {
  const { isConnected } = useSocket()
  const { phase, round, error, clearError } = useGame()

  useEffect(() => {
    if (!error) return
    const timeout = setTimeout(clearError, 5000)
    return () => clearTimeout(timeout)
  }, [error, clearError])

  if (!isConnected) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4">
        <LoaderCircle className="animate-spin text-indigo-400" size={44} />
        <p className="text-slate-400">Connecting…</p>
      </div>
    )
  }

  return (
    <>
      {phase === 'join' && <JoinScreen />}
      {phase === 'waiting' && <WaitingScreen />}
      {phase === 'drawing' && <DrawingScreen key={round?.round ?? 0} />}
      {phase === 'gallery' && <GalleryScreen />}
      {phase === 'voting' && <VotingScreen />}
      {phase === 'results' && <ResultsScreen />}
      <MuteButton />

      {error && (
        <div className="fixed inset-x-4 bottom-6 z-[60] rounded-xl bg-red-600 px-5 py-4 text-center font-semibold shadow-xl">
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
        <MobileApp />
      </GameProvider>
    </SocketProvider>
  )
}
