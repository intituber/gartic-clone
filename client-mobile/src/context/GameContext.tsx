import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { Drawing, ResultsPayload, RoomState, RoundInfo, VoteState } from '../types'
import { useSocket } from './SocketContext'

export type Phase = 'join' | 'waiting' | 'drawing' | 'gallery' | 'voting' | 'results'

interface GalleryInfo {
  round: number
  totalRounds: number
  isLast: boolean
  drawings: Drawing[]
}

interface GameContextValue {
  phase: Phase
  room: RoomState | null
  playerId: string | null
  round: RoundInfo | null
  roundDeadline: number
  gallery: GalleryInfo | null
  vote: VoteState | null
  myVote: number | null
  results: ResultsPayload | null
  submitted: boolean
  error: string | null
  joinRoom: (roomId: string, username: string) => void
  submitDrawing: (image: string) => void
  sendLiveFrame: (image: string) => void
  castVote: (stars: number) => void
  clearError: () => void
}

const GameContext = createContext<GameContextValue | undefined>(undefined)
const STORAGE_KEY = 'gartic-session'

function loadSession(): { roomId: string; playerId: string } | null {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')
  } catch {
    return null
  }
}

export function GameProvider({ children }: { children: ReactNode }) {
  const { socket, isConnected } = useSocket()
  const [phase, setPhase] = useState<Phase>('join')
  const [room, setRoom] = useState<RoomState | null>(null)
  const [playerId, setPlayerId] = useState<string | null>(null)
  const [round, setRound] = useState<RoundInfo | null>(null)
  const [roundDeadline, setRoundDeadline] = useState(0)
  const [gallery, setGallery] = useState<GalleryInfo | null>(null)
  const [vote, setVote] = useState<VoteState | null>(null)
  const [myVote, setMyVote] = useState<number | null>(null)
  const [results, setResults] = useState<ResultsPayload | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const voteIndex = useRef(-1)

  useEffect(() => {
    if (!socket) return

    const onRoomJoined = (data: RoomState & { playerId: string }) => {
      const { playerId: id, ...roomData } = data
      setRoom(roomData)
      setPlayerId(id)
      setError(null)
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ roomId: roomData.id, playerId: id }))
      setPhase((current) => (current === 'join' ? 'waiting' : current))
    }
    const onRoomUpdate = (data: RoomState) => {
      setRoom(data)
      if (data.status === 'lobby') setPhase((current) => (current === 'join' ? current : 'waiting'))
    }
    const onRoundStarted = (data: RoundInfo) => {
      setRound(data)
      setRoundDeadline(Date.now() + data.duration * 1000)
      setSubmitted(data.submitted)
      setPhase('drawing')
      setError(null)
    }
    const onRoundEnded = (data: GalleryInfo) => {
      setGallery(data)
      setSubmitted(false)
      setPhase('gallery')
    }
    const onVoteState = (data: VoteState) => {
      if (voteIndex.current !== data.index) {
        voteIndex.current = data.index
        setMyVote(null)
      }
      setVote(data)
      setPhase('voting')
    }
    const onVoteProgress = (data: { index: number; votedCount: number; eligibleCount: number }) =>
      setVote((prev) => (prev && prev.index === data.index ? { ...prev, ...data } : prev))
    const onResults = (data: ResultsPayload) => {
      setResults(data)
      setPhase('results')
    }
    const onReset = () => {
      voteIndex.current = -1
      setVote(null)
      setResults(null)
      setGallery(null)
      setPhase('waiting')
    }
    const onExpired = () => {
      localStorage.removeItem(STORAGE_KEY)
      setPlayerId(null)
      setRoom(null)
      setPhase('join')
    }
    const onError = (message: string) => setError(message)

    socket.on('roomJoined', onRoomJoined)
    socket.on('roomUpdate', onRoomUpdate)
    socket.on('roundStarted', onRoundStarted)
    socket.on('roundEnded', onRoundEnded)
    socket.on('voteState', onVoteState)
    socket.on('voteProgress', onVoteProgress)
    socket.on('results', onResults)
    socket.on('gameReset', onReset)
    socket.on('sessionExpired', onExpired)
    socket.on('error', onError)

    return () => {
      socket.off('roomJoined', onRoomJoined)
      socket.off('roomUpdate', onRoomUpdate)
      socket.off('roundStarted', onRoundStarted)
      socket.off('roundEnded', onRoundEnded)
      socket.off('voteState', onVoteState)
      socket.off('voteProgress', onVoteProgress)
      socket.off('results', onResults)
      socket.off('gameReset', onReset)
      socket.off('sessionExpired', onExpired)
      socket.off('error', onError)
    }
  }, [socket])

  useEffect(() => {
    if (!socket || !isConnected) return
    const session = loadSession()
    if (!session) return
    const urlRoom = new URLSearchParams(window.location.search).get('room')?.toUpperCase()
    if (urlRoom && urlRoom !== session.roomId) {
      localStorage.removeItem(STORAGE_KEY)
      return
    }
    socket.emit('rejoinPlayer', session)
  }, [socket, isConnected])

  const joinRoom = useCallback(
    (roomId: string, username: string) => {
      setError(null)
      socket?.emit('joinRoom', { roomId, username })
    },
    [socket],
  )

  const submitDrawing = useCallback(
    (image: string) => {
      if (submitted) return
      socket?.emit('submitDrawing', { image })
      setSubmitted(true)
    },
    [socket, submitted],
  )

  const sendLiveFrame = useCallback(
    (image: string) => {
      socket?.emit('liveFrame', { image })
    },
    [socket],
  )

  const castVote = useCallback(
    (stars: number) => {
      setMyVote(stars)
      socket?.emit('castVote', { stars })
    },
    [socket],
  )

  return (
    <GameContext.Provider
      value={{
        phase,
        room,
        playerId,
        round,
        roundDeadline,
        gallery,
        vote,
        myVote,
        results,
        submitted,
        error,
        joinRoom,
        submitDrawing,
        sendLiveFrame,
        castVote,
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
