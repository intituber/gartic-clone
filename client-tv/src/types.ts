export type RoomStatus = 'lobby' | 'drawing' | 'gallery'
export type GamePhase = 'lobby' | 'waiting' | 'drawing' | 'gallery'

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
