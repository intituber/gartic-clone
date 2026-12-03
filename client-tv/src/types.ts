export type RoomStatus = 'lobby' | 'drawing' | 'gallery' | 'voting' | 'results'
export type GamePhase = 'lobby' | 'waiting' | 'drawing' | 'gallery'

export interface Player {
  id: string
  username: string
  connected: boolean
}

export interface RoomState {
  id: string
  unitKey: string
  unitName: string
  words: string[]
  players: Player[]
  status: RoomStatus
  currentRound: number
  totalRounds: number
  duration: number
  hintsEnabled: boolean
  hint: { translation: string } | null
  currentWord: string | null
  roundEndsIn: number
  submittedCount: number
  submittedIds: string[]
  participantCount: number
}

export interface Drawing {
  key: string
  round: number
  playerId: string
  username: string
  word: string
  image: string
}

export const VOCABULARY_UNITS = {
  'Unit 1': {
    name: 'Introductions, Countries, Languages',
    words: ['France', 'Spanish', 'Hello', 'Passport', 'Culture', 'Language'],
  },
  'Unit 2': {
    name: 'Stories, TV, Films, Games, Prepositions',
    words: ['Movie', 'Controller', 'Story', 'Action', 'Preposition', 'Cinema'],
  },
  'Unit 3': {
    name: 'Everyday Objects, Life Events, History',
    words: ['Clock', 'History', 'Wedding', 'Phone', 'Event', 'Object'],
  },
  'Unit 4': {
    name: 'Goals, Success, Achievements, Word Families',
    words: ['Success', 'Goal', 'Diary', 'Achievement', 'Victory', 'Ambition'],
  },
  'Unit 5': {
    name: 'Money, Rooms, Furniture, Environment',
    words: ['Money', 'Chair', 'Table', 'Forest', 'Savings', 'Home'],
  },
} as const

export type UnitKey = keyof typeof VOCABULARY_UNITS

export interface VoteState {
  index: number
  total: number
  drawing: Drawing
  endsIn: number
  duration: number
  votedCount: number
  eligibleCount: number
}

export interface ScoredDrawing extends Drawing {
  points: number
  votes: number
  average: number
}

export interface RankingEntry {
  playerId: string
  username: string
  points: number
  drawings: number
}

export interface ResultsPayload {
  ranking: RankingEntry[]
  best: ScoredDrawing | null
  all: ScoredDrawing[]
}
