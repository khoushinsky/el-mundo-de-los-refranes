import { describe, expect, it } from 'vitest'
import type { Proverb } from './content'
import { recoverResolve, startDuel, takeTurn } from './duel'
import { buyItem, buyOutfit, equipOutfit, useItem } from './economy'
import { ENCOUNTER_KINDS, checkAnswer, makeEncounter, normalizeAnswer } from './encounters'
import { DAY, SKILLS, levelFor, masteryLevel, prioritizeProverbs, recordAttempt, skillLevel, xpForLevel } from './learning'
import { SAVE_KEY, exportSave, importSave, initialSave, readSave, writeSave } from './save'

const aSaying: Proverb = {
  id: 'give-and-take',
  expression: 'Hoy por ti, mañana por mí.',
  literal: 'Today for you, tomorrow for me.',
  meaning: 'Friends help one another.',
  equivalent: null,
  explanation: 'La gente que se quiere se ayuda de forma mutua.',
  region: 'valle',
  difficulty: 1,
  categories: ['amistad'],
  usage: 'vigente',
  regionalUsage: null,
  uncertainty: null,
  variants: ['Hoy por mí, mañana por ti.'],
  examples: [{ es: 'Hoy te riego las plantas; mañana me ayudas con la mudanza.', en: 'Today I water your plants; tomorrow you help me move.' }],
  scenarios: [{ es: 'Tu vecina cuida hoy de tus plantas y mañana tú recoges sus pedidos.', en: 'Your neighbor waters your plants today and you collect her parcels tomorrow.' }],
  distractors: [
    { es: 'Es mejor esperar el momento adecuado.', en: 'It is best to wait for the right moment.' },
    { es: 'Callar puede ser prudente.', en: 'Silence can be wise.' },
    { es: 'Conviene pensar con calma.', en: 'Slow thinking can be valuable.' },
  ],
  source: { article: 'Test fixture', revision: 1, section: 'Examples', ordinal: 1, license: 'Test material', references: [] },
}

const otherSayings = [
  { ...aSaying, id: 'second', expression: 'No hay prisa.', literal: 'There is no hurry.' },
  { ...aSaying, id: 'third', expression: 'Las cosas claras.', literal: 'Things should be clear.' },
  { ...aSaying, id: 'fourth', expression: 'Más vale tarde que nunca.', literal: 'Better late than never.' },
]
const sayings = [aSaying, ...otherSayings]

describe('spaced learning', () => {
  it('updates only the practiced skill and expands recall intervals', () => {
    const first = recordAttempt({}, aSaying.id, 'recall', true, 0)
    const second = recordAttempt(first, aSaying.id, 'recall', true, DAY)
    const third = recordAttempt(second, aSaying.id, 'recall', true, 4 * DAY)
    expect(first[aSaying.id].recall?.due).toBe(DAY)
    expect(second[aSaying.id].recall?.due).toBe(4 * DAY)
    expect(third[aSaying.id].recall?.interval).toBeGreaterThan(3)
    expect(third[aSaying.id].comprehension).toBeUndefined()
    expect(skillLevel(third[aSaying.id].recall)).toBe(3)
    expect(masteryLevel(third[aSaying.id])).toBe(3 / (SKILLS.length * 3))
  })

  it('prioritizes a missed saying and does not treat a hint as unaided recall', () => {
    const solved = recordAttempt({}, aSaying.id, 'context', true, 0)
    const missed = recordAttempt(solved, otherSayings[1].id, 'context', false, 0)
    expect(prioritizeProverbs(sayings, missed, 0)[0].id).toBe(otherSayings[1].id)
    const helped = recordAttempt(missed, otherSayings[1].id, 'context', true, 0, true)
    expect(helped[otherSayings[1].id].context?.streak).toBe(0)
    expect(helped[otherSayings[1].id].context?.interval).toBeLessThan(1)
  })

  it('aligns levels and their experience boundaries', () => {
    for (let level = 2; level <= 20; level += 1) {
      expect(levelFor(xpForLevel(level))).toBe(level)
      expect(levelFor(xpForLevel(level) - 1)).toBe(level - 1)
    }
  })
})

describe('encounter grading', () => {
  it('can generate and answer every activity through its intended presentation', () => {
    for (const kind of ENCOUNTER_KINDS) {
      const encounter = makeEncounter(aSaying, sayings, kind, 15)
      expect(encounter.kind).toBe(kind)
      expect(encounter.instruction.es).toBeTruthy()
      expect(encounter.instruction.en).toBeTruthy()
      if (encounter.presentation === 'choices') {
        expect(encounter.options).toHaveLength(4)
        expect(checkAnswer(encounter, 'correct')).toBe(true)
        expect(checkAnswer(encounter, 'wrong-1')).toBe(false)
      } else if (encounter.presentation === 'words') {
        const solution = aSaying.expression.match(/\p{L}+/gu) ?? []
        expect([...encounter.words].sort()).toEqual([...solution].sort())
        expect(encounter.words).not.toEqual(solution)
        expect(checkAnswer(encounter, solution)).toBe(true)
        expect(checkAnswer(encounter, ['mañana', 'hoy'])).toBe(false)
      } else {
        expect(encounter.prompt.es).toContain('_____')
        expect(checkAnswer(encounter, encounter.answers[0])).toBe(true)
        expect(checkAnswer(encounter, 'incorrecta')).toBe(false)
      }
    }
  })

  it('accepts authored alternatives and ignores accents, casing and punctuation', () => {
    const completion = makeEncounter(aSaying, sayings, 'completion', 10)
    expect(checkAnswer(completion, ' HOY POR MÍ... MAÑANA POR TI! ')).toBe(true)
    expect(normalizeAnswer('¿Él podría hacerlo?')).toBe('el podria hacerlo')
    expect(normalizeAnswer('AÑO')).not.toBe(normalizeAnswer('ANO'))
  })

  it('keeps English literal and equivalent translation prompts distinct', () => {
    const literal = makeEncounter(aSaying, sayings, 'translation', 3)
    const equivalent = makeEncounter({ ...aSaying, equivalent: 'One good turn deserves another.' }, sayings, 'translation', 3)
    expect(checkAnswer(literal, 'Today for you, tomorrow for me')).toBe(true)
    expect(checkAnswer(equivalent, 'One good turn deserves another')).toBe(true)
    expect(checkAnswer(equivalent, 'Today for you, tomorrow for me')).toBe(false)
  })
})

describe('durable game saves', () => {
  it('restores location, quest dependencies, practice state, items, outfit and volume', () => {
    const stored = new Map<string, string>()
    const storage = {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => { stored.set(key, value) },
    }
    const save = initialSave()
    save.started = true
    save.coins = 100
    save.position = { map: 'valle-posada', x: 8, y: 4, facing: 'left' }
    save.mastery = recordAttempt({}, aSaying.id, 'reconstruction', true, 1234)
    save.discovered.push('valle')
    save.badges.push('alba')
    save.quests['test-quest'] = 3
    save.settings.language = 'immersion'
    save.settings.sfx = 0
    const equipped = buyOutfit(save, 'indigo')

    expect(writeSave(equipped, storage)).toBe(true)
    expect(stored.has(SAVE_KEY)).toBe(true)
    expect(readSave(storage)).toEqual(equipped)
    expect(importSave(exportSave(equipped))).toEqual(equipped)
  })

  it('handles malformed saves, unsupported versions, and unavailable storage', () => {
    expect(() => importSave('{')).toThrow()
    expect(() => importSave(JSON.stringify({ ...initialSave(), version: 2 }))).toThrow()
    expect(() => importSave(JSON.stringify({ ...initialSave(), inventory: { ink: -1 } }))).toThrow()
    expect(() => importSave(JSON.stringify({ ...initialSave(), settings: { ...initialSave().settings, speech: 5 } }))).toThrow()
    expect(() => importSave(JSON.stringify({ ...initialSave(), quests: JSON.parse('{"__proto__":1}') }))).toThrow()

    const blocked = {
      getItem: () => { throw new Error('Blocked storage') },
      setItem: () => { throw new Error('Blocked storage') },
    }
    expect(readSave(blocked)).toEqual(initialSave())
    expect(writeSave(initialSave(), blocked)).toBe(false)
  })
})

describe('turn-based duels and supplies', () => {
  it('rewards difficulty and combos while counters reset the combo', () => {
    const start = startDuel(30, 20)
    const first = takeTurn(start, true, 1)
    const second = takeTurn(first, true, 3)
    const counter = takeTurn(second, false, 2)
    expect(first.damage).toEqual({ target: 'opponent', amount: 5 })
    expect(second.damage).toEqual({ target: 'opponent', amount: 9 })
    expect(second.combo).toBe(2)
    expect(counter.player).toBe(14)
    expect(counter.combo).toBe(0)
    expect(recoverResolve(counter, 20).player).toBe(20)
  })

  it('freezes a resolved duel and reaches either ending without a timer', () => {
    const victory = takeTurn(startDuel(4, 8), true, 1)
    const defeat = takeTurn(startDuel(8, 4), false, 1)
    expect(victory.status).toBe('victory')
    expect(defeat.status).toBe('defeat')
    expect(recoverResolve(defeat)).toBe(defeat)
    expect(takeTurn(victory, false, 3)).toBe(victory)
  })

  it('prices purchases and prevents spending or using unowned items', () => {
    const start = initialSave()
    expect(buyItem(start, 'feather')).toBe(start)
    expect(equipOutfit(start, 'jade')).toBe(start)
    const purchase = buyItem(start, 'ink')
    expect(purchase.coins).toBe(start.coins - 10)
    expect(purchase.inventory.ink).toBe(start.inventory.ink + 1)
    const used = useItem(start, 'tea')
    expect(used.inventory.tea).toBe(0)
    expect(useItem(used, 'tea')).toBe(used)
  })
})
