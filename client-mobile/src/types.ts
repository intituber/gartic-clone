export type RoomStatus = 'lobby' | 'drawing' | 'gallery'

export interface Player {
  id: string
  username: string
}

export interface RoomState {
  id: string
  unitKey: string
  unitName: string
  words: string[]
  players: Player[]
  status: RoomStatus
  currentRound: number
  duration: number
  currentWord: string | null
  submittedCount: number
}

export interface Drawing {
  playerId: string
  username: string
  word: string
  image: string
}

export interface RoundInfo {
  round: number
  word: string
  duration: number
}
