export type Localized = { es: string; en: string }
export type Difficulty = 1 | 2 | 3

export interface Proverb {
  id: string
  expression: string
  literal: string
  meaning: string
  equivalent: string | null
  explanation: string
  region: string
  difficulty: Difficulty
  categories: string[]
  usage: string
  regionalUsage: string | null
  uncertainty: string | null
  variants: string[]
  examples: Localized[]
  scenarios: Localized[]
  distractors: Localized[]
  source: {
    article: string
    revision: number
    section: string
    ordinal: number
    license: string
    references: string[]
  }
}
