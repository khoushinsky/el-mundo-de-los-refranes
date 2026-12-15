import { describe, expect, it } from 'vitest'
import source from '../content/wikipedia-source.json'
import { collection, finalTrials } from '../content/collection'
import {
  advanceBoss, answerBoss, bossOutcome, byRegion, chapterProgress, chooseStarter, collect,
  finalRequired, hasCompleteCollection, owned, proverbs, sourcesAt, startBoss, starters, totalLearned,
} from '../game/progress'
import { route } from '../game/story'
import { MAPS } from '../world/maps'
import { ENCOUNTER_KINDS, checkAnswer, makeEncounter } from './encounters'
import { exportSave, importSave, initialSave } from './save'

describe('Wikipedia corpus at runtime', () => {
  it('keeps every source entry unique and in a playable region', () => {
    expect(proverbs).toHaveLength(source.entries.length)
    expect(new Set(proverbs.map((entry) => entry.id)).size).toBe(proverbs.length)
    expect(new Set(proverbs.map((entry) => entry.expression)).size).toBe(proverbs.length)
    expect(new Set(proverbs.map((entry) => entry.source.ordinal)).size).toBe(proverbs.length)
    for (const entry of proverbs) {
      expect(source.entries.find((record) => record.ordinal === entry.source.ordinal)?.expression).toBe(entry.expression)
      expect(byRegion.get(entry.region as (typeof route)[number])).toContain(entry)
    }
  })

  it('can generate, solve, and grade each encounter type for every saying', () => {
    for (const [index, proverb] of proverbs.entries()) {
      for (const kind of ENCOUNTER_KINDS) {
        const encounter = makeEncounter(proverb, proverbs, kind, index + 17)
        expect(encounter.prompt.es, proverb.id + ' ' + kind).toBeTruthy()
        expect(encounter.prompt.en, proverb.id + ' ' + kind).toBeTruthy()
        if (encounter.presentation === 'choices') {
          expect(encounter.options).toHaveLength(4)
          expect(checkAnswer(encounter, 'correct')).toBe(true)
          expect(checkAnswer(encounter, 'wrong-1')).toBe(false)
        } else {
          expect(checkAnswer(encounter, proverb.expression)).toBe(true)
          expect(checkAnswer(encounter, 'contenido de prueba')).toBe(false)
          for (const variant of proverb.variants) expect(checkAnswer(encounter, variant)).toBe(true)
        }
      }
    }
  })

  it('does not present other applicable sayings as contextual decoys', () => {
    const patience = proverbs.find((proverb) => proverb.id === 'palabra')!
    const similar = proverbs.filter((proverb) => ['sancho', 'boca', 'verdades'].includes(proverb.id))
    for (let seed = 0; seed < 12; seed += 1) {
      const options = makeEncounter(patience, proverbs, 'context', seed).options.map((option) => option.es)
      expect(similar.some((proverb) => options.includes(proverb.expression))).toBe(false)
    }
  })
})

describe('the collection campaign', () => {
  function fillPurse(save: ReturnType<typeof initialSave>) {
    for (let previous = -1; previous !== totalLearned(save);) {
      previous = totalLearned(save)
      for (const source of collection) {
        if (sourcesAt(save, source.target)[0] !== source) continue
        if (source.kind === 'exchange' && !owned(save).includes(source.requires)) continue
        save = collect(save, source, source.requires)
      }
    }
    return save
  }

  it.each(starters.map(({ id }) => id))('completes the collection through the actual site order with %s', (starter) => {
    const save = initialSave()
    expect(startBoss(save)).toBeUndefined()
    const first = chooseStarter(save, starter)
    expect(owned(first)).toEqual([starter])
    expect(chooseStarter(first, 'fe')).toBe(first)
    expect(startBoss(first)).toBeUndefined()
    const full = fillPurse(first)
    expect(new Set(owned(full))).toEqual(new Set(proverbs.map(({ id }) => id)))
    expect(hasCompleteCollection(full)).toBe(true)
    expect(full.finished).toBe(false)
    for (const region of route) expect(chapterProgress(full, region)).toBe(byRegion.get(region)?.length)
    expect(importSave(exportSave(full)).collection).toEqual(full.collection)
    expect(startBoss(full)?.trials).toHaveLength(route.length)
  })

  it('never acquires a new expression from an incorrect or unavailable offering', () => {
    const start = chooseStarter(initialSave(), 'tiempos')
    const exchange = collection.find((entry) => entry.id === 'oven-list')!
    const mistaken = collect(start, exchange, 'llueve')
    expect(mistaken).toBe(start)
    const before = collect(start, collection.find((entry) => entry.id === 'ink-seal')!)
    const wrong = collect(before, exchange, 'escribano')
    expect(owned(wrong)).toEqual(['tiempos', 'escribano'])
    expect(wrong.mastery.escribano.context?.correct).toBe(0)
    const correct = collect(wrong, exchange, 'tiempos')
    expect(owned(correct)).toEqual(['tiempos', 'escribano', 'gallo'])
    expect(collect(correct, exchange, 'tiempos')).toBe(correct)
  })

  it('assigns every source to a physical site and teaches exactly one new saying there', () => {
    expect(collection).toHaveLength(proverbs.length)
    expect(new Set(collection.map((entry) => entry.proverb)).size).toBe(proverbs.length)
    for (const source of collection) {
      const target = Object.values(MAPS).flatMap((map) => map.targets).find(({ id }) => id === source.target)
      expect(target?.region).toBe(source.region)
      if (source.kind === 'observe') expect(new Set(source.lines.map((line) => line.speaker)).size).toBeGreaterThan(1)
    }
  })

  it('can lose the final challenge, retry, and complete it with the collected purse', () => {
    let save = fillPurse(chooseStarter(initialSave(), 'escribano'))
    let trial = startBoss(save)!
    for (let index = 0; index < 3; index += 1) {
      const answer = trial.trials[trial.index].answer
      const unknown = answerBoss(save, trial, 'invalid-option')
      expect(unknown.save).toBe(save)
      const wrong = owned(save).find((entry) => entry !== answer)!
      const result = answerBoss(save, trial, wrong)
      expect(result.battle.reply?.correct).toBe(false)
      save = result.save
      trial = advanceBoss(result.battle)
    }
    expect(bossOutcome(trial)).toBe('lost')
    expect(save.finished).toBe(false)
    trial = startBoss(save)!
    expect(new Set(trial.trials.map((item) => item.answer))).toEqual(new Set(finalTrials.map((item) => item.answer)))
    const coins = save.coins
    for (let index = 0; index < finalRequired; index += 1) {
      const result = answerBoss(save, trial, trial.trials[trial.index].answer)
      save = result.save
      trial = advanceBoss(result.battle)
    }
    expect(bossOutcome(trial)).toBe('won')
    expect(save.finished).toBe(true)
    expect(save.coins).toBe(coins + 50)
    expect(importSave(exportSave(save)).finished).toBe(true)
  })
})
