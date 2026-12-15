import type { Localized, Proverb } from './content'
import type { ProverbMastery, Skill } from './learning'

export const ENCOUNTER_KINDS = [
  'interpretation', 'context', 'reconstruction', 'completion', 'translation',
  'listening', 'dialogue', 'deduction', 'environment',
] as const
export type EncounterKind = (typeof ENCOUNTER_KINDS)[number]
export type EncounterPresentation = 'choices' | 'words' | 'input'

export interface EncounterOption extends Localized {
  id: string
}

export interface Encounter {
  proverb: Proverb
  kind: EncounterKind
  skill: Skill
  presentation: EncounterPresentation
  instruction: Localized
  prompt: Localized
  clue: Localized
  options: EncounterOption[]
  words: string[]
  answers: string[]
}

export const ENCOUNTER_LABELS: Record<EncounterKind, Localized> = {
  interpretation: { es: 'Interpretación', en: 'Interpretation' },
  context: { es: 'Aplicación', en: 'In context' },
  reconstruction: { es: 'Reconstrucción', en: 'Reconstruction' },
  completion: { es: 'Palabra perdida', en: 'Missing word' },
  translation: { es: 'Traducción', en: 'Translation' },
  listening: { es: 'Escucha', en: 'Listening' },
  dialogue: { es: 'Diálogo', en: 'Dialogue' },
  deduction: { es: 'Deducción', en: 'Deduction' },
  environment: { es: 'Acertijo', en: 'Riddle' },
}

const SKILL_BY_KIND: Record<EncounterKind, Skill> = {
  interpretation: 'comprehension',
  context: 'context',
  reconstruction: 'reconstruction',
  completion: 'recall',
  translation: 'recognition',
  listening: 'recognition',
  dialogue: 'context',
  deduction: 'comprehension',
  environment: 'recall',
}

const OVERLAPPING_MEANINGS = [
  ['desgracias', 'mal'],
  ['sancho', 'boca', 'palabra', 'verdades'],
  ['gallo', 'gallinero'],
  ['rosas', 'harina', 'oregano'],
  ['martes', 'manana', 'tiempo'],
  ['buhonero', 'gallina', 'ladrador'],
]

function sameText(value: string): Localized {
  return { es: value, en: value }
}

export function normalizeAnswer(answer: string): string {
  return answer.toLocaleLowerCase('es')
    .normalize('NFD')
    .replace(/n\u0303/g, 'ñ')
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

function shuffled<T>(values: readonly T[], seed: number): T[] {
  const result = [...values]
  let state = (Math.trunc(seed) || 1) >>> 0
  for (let index = result.length - 1; index > 0; index -= 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    const target = Math.floor((state / 4294967296) * (index + 1))
    const previous = result[index]
    result[index] = result[target]
    result[target] = previous
  }
  return result
}

function distinctOptions(correct: Localized, distractors: Localized[], seed: number): EncounterOption[] {
  const spanish = new Set([normalizeAnswer(correct.es)])
  const english = new Set([normalizeAnswer(correct.en)])
  const options: EncounterOption[] = [{ id: 'correct', ...correct }]
  for (const option of distractors) {
    const es = normalizeAnswer(option.es)
    const en = normalizeAnswer(option.en)
    if (!es || !en || spanish.has(es) || english.has(en)) continue
    spanish.add(es)
    english.add(en)
    options.push({ id: 'wrong-' + options.length, ...option })
    if (options.length === 4) break
  }
  return shuffled(options, seed + 391)
}

function wordsFrom(expression: string): string[] {
  return expression.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu) ?? []
}

function wordBank(words: string[], seed: number): string[] {
  const result = shuffled(words, seed + 551)
  if (result.length > 1 && result.join(' ') === words.join(' ')) {
    const first = result.shift()
    if (first !== undefined) result.push(first)
  }
  return result
}

function closestProverbs(proverb: Proverb, all: readonly Proverb[], seed: number): Proverb[] {
  const accepted = new Set([proverb.expression, ...proverb.variants].map(normalizeAnswer))
  const overlapping = new Set(OVERLAPPING_MEANINGS.filter((group) => group.includes(proverb.id)).flat())
  return shuffled(all, seed + 649)
    .filter((other) => other.id !== proverb.id && !overlapping.has(other.id) && !accepted.has(normalizeAnswer(other.expression)))
    .sort((first, second) => Number(second.region === proverb.region) - Number(first.region === proverb.region))
}

export function makeEncounter(
  proverb: Proverb,
  all: readonly Proverb[],
  kind: EncounterKind = 'interpretation',
  seed = Date.now(),
): Encounter {
  const alternatives = closestProverbs(proverb, all, seed)
  const scenario = proverb.scenarios[Math.abs(seed) % proverb.scenarios.length]
    ?? proverb.examples[0]
    ?? { es: proverb.explanation, en: proverb.meaning }
  const example = proverb.examples[Math.abs(seed + 1) % proverb.examples.length] ?? scenario
  const meaning = { es: proverb.explanation, en: proverb.meaning }
  const expression = sameText(proverb.expression)
  const meanings = [...proverb.distractors, ...alternatives.map((other) => ({ es: other.explanation, en: other.meaning }))]
  const sayings = alternatives.map((other) => sameText(other.expression))
  const accepted = [proverb.expression, ...proverb.variants]
  const words = wordsFrom(proverb.expression)
  const base = {
    proverb,
    kind,
    skill: SKILL_BY_KIND[kind],
    prompt: expression,
    clue: example,
    answers: accepted,
    options: [],
    words: [],
  }

  switch (kind) {
    case 'interpretation':
      return {
        ...base,
        presentation: 'choices',
        instruction: { es: '¿Qué quiere decir el refrán?', en: 'What does the saying mean?' },
        options: distinctOptions(meaning, meanings, seed),
      }
    case 'deduction':
      return {
        ...base,
        presentation: 'choices',
        instruction: { es: 'Lee la situación y deduce el sentido del refrán.', en: 'Use the situation to infer the meaning.' },
        prompt: { es: scenario.es + '\n\n«' + proverb.expression + '»', en: scenario.en + '\n\n«' + proverb.expression + '»' },
        options: distinctOptions(meaning, meanings, seed),
      }
    case 'context':
      return {
        ...base,
        presentation: 'choices',
        instruction: { es: '¿Qué refrán encaja mejor?', en: 'Which saying fits this situation?' },
        prompt: scenario,
        options: distinctOptions(expression, sayings, seed),
      }
    case 'dialogue':
      return {
        ...base,
        presentation: 'choices',
        instruction: { es: 'Responde con un refrán.', en: 'Reply with a proverb.' },
        prompt: scenario,
        options: distinctOptions(expression, sayings, seed),
      }
    case 'translation': {
      const translation = sameText(proverb.equivalent ?? proverb.literal)
      const choices = alternatives.map((other) => sameText(other.equivalent ?? other.literal))
      return {
        ...base,
        presentation: 'choices',
        instruction: proverb.equivalent
          ? { es: 'Elige la expresión inglesa equivalente.', en: 'Choose the equivalent English saying.' }
          : { es: 'Elige la traducción literal en inglés.', en: 'Choose the literal English translation.' },
        options: distinctOptions(translation, choices, seed),
      }
    }
    case 'reconstruction':
      return {
        ...base,
        presentation: 'words',
        instruction: { es: 'Ordena las palabras del refrán.', en: 'Tap the words in the correct order.' },
        prompt: meaning,
        words: wordBank(words, seed),
      }
    case 'listening':
      return {
        ...base,
        presentation: 'words',
        instruction: { es: 'Escucha y reconstruye el refrán.', en: 'Listen, then assemble the saying.' },
        prompt: {
          es: 'Escucha la voz tantas veces como necesites.',
          en: 'You can replay the reading as often as you need.',
        },
        words: wordBank(words, seed),
      }
    case 'environment':
      return {
        ...base,
        presentation: 'words',
        instruction: { es: 'Ordena las palabras para resolver el acertijo.', en: 'Arrange the words to solve the riddle.' },
        prompt: scenario,
        words: wordBank(words, seed),
      }
    case 'completion': {
      const eligible = words.map((word, index) => ({ word, index }))
        .filter(({ word }) => word.length >= 4)
      const pool = eligible.length ? eligible : words.map((word, index) => ({ word, index }))
      const missing = pool[Math.abs(seed) % pool.length]
      if (!missing) return makeEncounter(proverb, all, 'reconstruction', seed)
      let index = 0
      const masked = proverb.expression.replace(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu, (word) => {
        const placeholder = index === missing.index ? '_____' : word
        index += 1
        return placeholder
      })
      return {
        ...base,
        presentation: 'input',
        instruction: { es: 'Escribe la palabra que falta.', en: 'Type the missing word.' },
        prompt: sameText(masked),
        answers: [missing.word, ...accepted],
      }
    }
  }
}

export function checkAnswer(encounter: Encounter, answer: string | readonly string[]): boolean {
  const value = typeof answer === 'string' ? answer : answer.join(' ')
  if (encounter.presentation === 'choices') {
    const correct = encounter.options.find((option) => option.id === 'correct')
    if (!correct) return false
    const normalized = normalizeAnswer(value)
    return value === correct.id || normalizeAnswer(correct.es) === normalized || normalizeAnswer(correct.en) === normalized
      || ((encounter.kind === 'context' || encounter.kind === 'dialogue')
        && encounter.answers.some((accepted) => normalizeAnswer(accepted) === normalized))
  }
  return encounter.answers.some((accepted) => normalizeAnswer(accepted) === normalizeAnswer(value))
}

const FIRST_KINDS = ['context', 'interpretation', 'completion', 'reconstruction', 'deduction'] as const
const PRACTICE_KINDS = [
  'completion', 'deduction', 'context', 'reconstruction', 'translation', 'dialogue', 'listening', 'interpretation',
] as const

export function chooseKind(proverb: Proverb, mastery: ProverbMastery | undefined, sequence = 0, now = Date.now()): EncounterKind {
  if (!mastery || !Object.keys(mastery).length) return FIRST_KINDS[Math.abs(sequence + proverb.difficulty) % FIRST_KINDS.length]
  const order = PRACTICE_KINDS.map((_, index) => PRACTICE_KINDS[Math.abs(sequence + index) % PRACTICE_KINDS.length])
  const overdue = order.find((kind) => {
    const skill = mastery[SKILL_BY_KIND[kind]]
    return skill && skill.due <= now && skill.streak === 0
  })
  return overdue ?? order.find((kind) => !mastery[SKILL_BY_KIND[kind]]) ?? order[0]
}
