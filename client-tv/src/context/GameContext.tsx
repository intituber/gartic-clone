import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import type { Drawing, RoomState, UnitKey } from '../types'
import { useSocket } from './SocketContext'

interface GameContextValue {
  room: RoomState | null
  drawings: Drawing[]
  joinUrl: string
  error: string | null
  createRoom: (unitKey: UnitKey) => void
  startGame: () => void
  nextRound: () => void
  reset: () => void
  clearError: () => void
}

const GameContext = createContext<GameContextValue | undefined>(undefined)

function mobileUrl(roomId: string) {
  const base = import.meta.env.VITE_MOBILE_URL || window.location.origin
  return `${base.replace(/\/$/, '')}/?room=${roomId}`
}

export function GameProvider({ children }: { children: ReactNode }) {
  const { socket } = useSocket()
  const [room, setRoom] = useState<RoomState | null>(null)
  const [drawings, setDrawings] = useState<Drawing[]>([])
  const [joinUrl, setJoinUrl] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!socket) return

    const onRoomCreated = (data: RoomState & { joinUrl?: string }) => {
      setRoom(data)
      setDrawings([])
      setJoinUrl(data.joinUrl || mobileUrl(data.id))
      setError(null)
    }
    const onRoomUpdate = (data: RoomState) => setRoom(data)
    const onRoundEnded = (data: { drawings: Drawing[] }) => setDrawings(data.drawings)
    const onError = (message: string) => setError(message)

    socket.on('roomCreated', onRoomCreated)
    socket.on('roomUpdate', onRoomUpdate)
    socket.on('roundEnded', onRoundEnded)
    socket.on('error', onError)

    return () => {
      socket.off('roomCreated', onRoomCreated)
      socket.off('roomUpdate', onRoomUpdate)
      socket.off('roundEnded', onRoundEnded)
      socket.off('error', onError)
    }
  }, [socket])

  const createRoom = useCallback(
    (unitKey: UnitKey) => socket?.emit('createRoom', { unitKey }),
    [socket],
  )
  const startGame = useCallback(() => {
    if (room) socket?.emit('startGame', { roomId: room.id })
  }, [socket, room])
  const nextRound = useCallback(() => {
    if (room) socket?.emit('nextRound', { roomId: room.id })
  }, [socket, room])
  const reset = useCallback(() => {
    setRoom(null)
    setDrawings([])
    setJoinUrl('')
    setError(null)
  }, [])

  return (
    <GameContext.Provider
      value={{
        room,
        drawings,
        joinUrl,
        error,
        createRoom,
        startGame,
        nextRound,
        reset,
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
