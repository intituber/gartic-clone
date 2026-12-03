import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Drawing, ResultsPayload, RoomState, UnitKey, VoteState } from '../types'
import { useSocket } from './SocketContext'

interface CreateOptions {
  unitKey: UnitKey
  words: string[]
  rounds: number
  hints: boolean
}

interface GalleryInfo {
  round: number
  totalRounds: number
  isLast: boolean
  drawings: Drawing[]
}

interface GameContextValue {
  room: RoomState | null
  gallery: GalleryInfo | null
  live: Record<string, string>
  vote: VoteState | null
  results: ResultsPayload | null
  joinUrl: string
  error: string | null
  createRoom: (options: CreateOptions) => void
  startGame: () => void
  nextRound: () => void
  skipVote: () => void
  playAgain: () => void
  reset: () => void
  clearError: () => void
}

const GameContext = createContext<GameContextValue | undefined>(undefined)
const STORAGE_KEY = 'gartic-host'

function mobileUrl(roomId: string) {
  const base = import.meta.env.VITE_MOBILE_URL || window.location.origin
  return `${base.replace(/\/$/, '')}/?room=${roomId}`
}

function saveSession(roomId: string, hostToken: string) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ roomId, hostToken }))
}

function loadSession(): { roomId: string; hostToken: string } | null {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')
  } catch {
    return null
  }
}

export function GameProvider({ children }: { children: ReactNode }) {
  const { socket, isConnected } = useSocket()
  const [room, setRoom] = useState<RoomState | null>(null)
  const [gallery, setGallery] = useState<GalleryInfo | null>(null)
  const [live, setLive] = useState<Record<string, string>>({})
  const [vote, setVote] = useState<VoteState | null>(null)
  const [results, setResults] = useState<ResultsPayload | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!socket) return

    const onRoomCreated = (data: RoomState & { hostToken: string }) => {
      const { hostToken, ...roomData } = data
      saveSession(roomData.id, hostToken)
      setRoom(roomData)
      setError(null)
    }
    const onRoomUpdate = (data: RoomState) => {
      setRoom((prev) => {
        if (prev && data.status === 'drawing' && prev.currentRound !== data.currentRound) setLive({})
        return data
      })
    }
    const onRoundEnded = (data: GalleryInfo) => setGallery(data)
    const onVoteState = (data: VoteState) => setVote(data)
    const onVoteProgress = (data: { index: number; votedCount: number; eligibleCount: number }) =>
      setVote((prev) => (prev && prev.index === data.index ? { ...prev, ...data } : prev))
    const onResults = (data: ResultsPayload) => setResults(data)
    const onLive = ({ playerId, image }: { playerId: string; image: string }) =>
      setLive((prev) => ({ ...prev, [playerId]: image }))
    const onReset = () => {
      setGallery(null)
      setVote(null)
      setResults(null)
      setLive({})
    }
    const onExpired = () => localStorage.removeItem(STORAGE_KEY)
    const onError = (message: string) => setError(message)

    socket.on('roomCreated', onRoomCreated)
    socket.on('roomRejoined', onRoomCreated)
    socket.on('roomUpdate', onRoomUpdate)
    socket.on('roundEnded', onRoundEnded)
    socket.on('voteState', onVoteState)
    socket.on('voteProgress', onVoteProgress)
    socket.on('results', onResults)
    socket.on('liveFrame', onLive)
    socket.on('gameReset', onReset)
    socket.on('sessionExpired', onExpired)
    socket.on('error', onError)

    return () => {
      socket.off('roomCreated', onRoomCreated)
      socket.off('roomRejoined', onRoomCreated)
      socket.off('roomUpdate', onRoomUpdate)
      socket.off('roundEnded', onRoundEnded)
      socket.off('voteState', onVoteState)
      socket.off('voteProgress', onVoteProgress)
      socket.off('results', onResults)
      socket.off('liveFrame', onLive)
      socket.off('gameReset', onReset)
      socket.off('sessionExpired', onExpired)
      socket.off('error', onError)
    }
  }, [socket])

  useEffect(() => {
    if (!socket || !isConnected) return
    const session = loadSession()
    if (session) socket.emit('rejoinHost', session)
  }, [socket, isConnected])

  const joinUrl = useMemo(() => (room ? mobileUrl(room.id) : ''), [room?.id])

  const createRoom = useCallback(
    (options: CreateOptions) => socket?.emit('createRoom', options),
    [socket],
  )
  const startGame = useCallback(() => socket?.emit('startGame'), [socket])
  const nextRound = useCallback(() => socket?.emit('nextRound'), [socket])
  const skipVote = useCallback(() => socket?.emit('skipVote'), [socket])
  const playAgain = useCallback(() => socket?.emit('playAgain'), [socket])
  const reset = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
    setRoom(null)
    setGallery(null)
    setVote(null)
    setResults(null)
    setLive({})
    setError(null)
  }, [])

  return (
    <GameContext.Provider
      value={{
        room,
        gallery,
        live,
        vote,
        results,
        joinUrl,
        error,
        createRoom,
        startGame,
        nextRound,
        skipVote,
        playAgain,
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
