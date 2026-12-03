import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import type { Drawing, RoomState, RoundInfo } from '../types'
import { useSocket } from './SocketContext'

export type Phase = 'join' | 'waiting' | 'drawing' | 'gallery'

interface GameContextValue {
  phase: Phase
  room: RoomState | null
  playerId: string | null
  round: RoundInfo | null
  drawings: Drawing[]
  submitted: boolean
  error: string | null
  joinRoom: (roomId: string, username: string) => void
  submitDrawing: (image: string) => void
  clearError: () => void
}

const GameContext = createContext<GameContextValue | undefined>(undefined)

export function GameProvider({ children }: { children: ReactNode }) {
  const { socket } = useSocket()
  const [phase, setPhase] = useState<Phase>('join')
  const [room, setRoom] = useState<RoomState | null>(null)
  const [playerId, setPlayerId] = useState<string | null>(null)
  const [round, setRound] = useState<RoundInfo | null>(null)
  const [drawings, setDrawings] = useState<Drawing[]>([])
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!socket) return

    const onRoomJoined = (data: RoomState & { playerId: string }) => {
      const { playerId: id, ...roomData } = data
      setRoom(roomData)
      setPlayerId(id)
      setError(null)
      setPhase(roomData.status === 'gallery' ? 'gallery' : 'waiting')
    }
    const onRoomUpdate = (data: RoomState) => setRoom(data)
    const onRoundStarted = (data: RoundInfo) => {
      setRound(data)
      setSubmitted(false)
      setDrawings([])
      setPhase('drawing')
      setError(null)
    }
    const onRoundEnded = (data: { drawings: Drawing[] }) => {
      setDrawings(data.drawings)
      setSubmitted(false)
      setPhase('gallery')
    }
    const onError = (message: string) => setError(message)

    socket.on('roomJoined', onRoomJoined)
    socket.on('roomUpdate', onRoomUpdate)
    socket.on('roundStarted', onRoundStarted)
    socket.on('roundEnded', onRoundEnded)
    socket.on('error', onError)

    return () => {
      socket.off('roomJoined', onRoomJoined)
      socket.off('roomUpdate', onRoomUpdate)
      socket.off('roundStarted', onRoundStarted)
      socket.off('roundEnded', onRoundEnded)
      socket.off('error', onError)
    }
  }, [socket])

  const joinRoom = useCallback(
    (roomId: string, username: string) => {
      setError(null)
      socket?.emit('joinRoom', { roomId, username })
    },
    [socket],
  )

  const submitDrawing = useCallback(
    (image: string) => {
      if (!room || !round || submitted) return
      socket?.emit('submitDrawing', { roomId: room.id, image })
      setSubmitted(true)
    },
    [socket, room, round, submitted],
  )

  return (
    <GameContext.Provider
      value={{
        phase,
        room,
        playerId,
        round,
        drawings,
        submitted,
        error,
        joinRoom,
        submitDrawing,
        clearError: () => setError(null),
      }}
    >
      {children}
    </GameContext.Provider>
  )
}

export function useGame() {
  const context = useContext(GameContext)
  if (!context) throw new Error('useGame must be used within a GameProvider')
  return context
}
