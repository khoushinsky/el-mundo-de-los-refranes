import { SKILLS, type Mastery } from './learning'

export type Language = 'assisted' | 'intermediate' | 'immersion'
export type Direction = 'up' | 'down' | 'left' | 'right'

export interface SavePosition {
  map: string
  x: number
  y: number
  facing: Direction
}

export interface Settings {
  language: Language
  music: number
  sfx: number
  speech: number
  voiceAuto?: boolean
}

export interface GameSave {
  version: 1
  started: boolean
  collection?: { starter?: string; proverbs: string[] }
  position: SavePosition
  xp: number
  coins: number
  outfit: string
  wardrobe: string[]
  inventory: Record<string, number>
  discovered: string[]
  badges: string[]
  quests: Record<string, number>
  mastery: Mastery
  settings: Settings
  steps: number
  finished: boolean
}

export const SAVE_KEY = 'refranero.game.v1'
const MAX_SAVE_LENGTH = 1_000_000
const IDENTIFIER = /^[\p{L}\p{N}_-]{1,80}$/u
const LANGUAGES = new Set<unknown>(['assisted', 'intermediate', 'immersion'])
const DIRECTIONS = new Set<unknown>(['up', 'down', 'left', 'right'])
type StorageAccess = Pick<Storage, 'getItem' | 'setItem'>

export function initialSave(): GameSave {
  return {
    version: 1,
    started: false,
    position: { map: 'alba', x: 17, y: 15, facing: 'up' },
    xp: 0,
    coins: 30,
    outfit: 'apprentice',
    wardrobe: ['apprentice'],
    inventory: { ink: 1, tea: 1 },
    discovered: ['alba'],
    badges: [],
    quests: {},
    mastery: {},
    settings: { language: 'assisted', music: 0.22, sfx: 0.48, speech: 0.85 },
    steps: 0,
    finished: false,
  }
}

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function number(value: unknown, minimum: number, maximum: number, integer = true): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= minimum && value <= maximum
    && (!integer || Number.isInteger(value))
}

function id(value: unknown): value is string {
  return typeof value === 'string' && IDENTIFIER.test(value)
    && !['__proto__', 'constructor', 'prototype'].includes(value)
}

function list(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(id) && new Set(value).size === value.length
}

function counts(value: unknown): value is Record<string, number> {
  return object(value) && Object.entries(value).every(([key, count]) => id(key) && number(count, 0, 10_000_000))
}

function mastery(value: unknown): value is Mastery {
  return object(value) && Object.entries(value).every(([proverb, skills]) =>
    id(proverb) && object(skills) && Object.entries(skills).every(([skill, state]) => {
      if (!SKILLS.some((entry) => entry === skill) || !object(state)) return false
      return number(state.attempts, 1, 10_000_000)
        && number(state.correct, 0, state.attempts)
        && number(state.streak, 0, state.correct)
        && number(state.interval, 0, 180, false)
        && number(state.ease, 1.3, 3.5, false)
        && number(state.lastSeen, 0, 9_000_000_000_000)
        && number(state.due, state.lastSeen, 9_000_000_000_000)
    }),
  )
}

function localStorageAccess(): StorageAccess {
  return globalThis.localStorage
}

export function importSave(content: string): GameSave {
  if (content.length > MAX_SAVE_LENGTH) throw new Error('This save file exceeds the supported size.')
  let value: unknown
  try {
    value = JSON.parse(content)
  } catch {
    throw new Error('This file is not valid save data.')
  }

  if (!object(value) || value.version !== 1) throw new Error('This save version is unsupported.')
  const { position, settings, collection } = value
  if (typeof value.started !== 'boolean' || typeof value.finished !== 'boolean'
    || (collection !== undefined && (!object(collection) || !list(collection.proverbs)
      || (collection.starter !== undefined && (!id(collection.starter) || !collection.proverbs.includes(collection.starter)))))
    || !object(position) || !id(position.map) || !number(position.x, 0, 500) || !number(position.y, 0, 500)
    || !DIRECTIONS.has(position.facing)
    || !number(value.xp, 0, 10_000_000) || !number(value.coins, 0, 10_000_000)
    || !number(value.steps, 0, 500_000_000)
    || !id(value.outfit) || !list(value.wardrobe) || !value.wardrobe.includes(value.outfit)
    || !list(value.discovered) || !list(value.badges) || !counts(value.quests) || !counts(value.inventory)
    || !mastery(value.mastery)
    || !object(settings) || !LANGUAGES.has(settings.language)
    || !number(settings.music, 0, 1, false) || !number(settings.sfx, 0, 1, false)
    || !number(settings.speech, 0, 1, false)
    || (settings.voiceAuto !== undefined && typeof settings.voiceAuto !== 'boolean')) {
    throw new Error('This save is incomplete or contains invalid values.')
  }
  return value as unknown as GameSave
}

export function exportSave(save: GameSave): string {
  return JSON.stringify(save, null, 2)
}

export function readSave(storage?: StorageAccess): GameSave {
  try {
    const content = (storage ?? localStorageAccess()).getItem(SAVE_KEY)
    return content ? importSave(content) : initialSave()
  } catch {
    return initialSave()
  }
}

export function writeSave(save: GameSave, storage?: StorageAccess): boolean {
  try {
    (storage ?? localStorageAccess()).setItem(SAVE_KEY, JSON.stringify(save))
    return true
  } catch {
    return false
  }
}
