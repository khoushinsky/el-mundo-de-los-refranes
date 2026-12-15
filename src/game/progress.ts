import corpus from '../content/proverbs.json';
import { collection, finalTrials, starterIds, type CollectionSource, type FinalTrial } from '../content/collection';
import type { Proverb } from '../systems/content';
import { prioritizeProverbs, recordAttempt, wasSolved } from '../systems/learning';
import type { GameSave } from '../systems/save';
import { route, type Region } from './story';

export const proverbs = corpus as Proverb[];
export const proverbById = new Map(proverbs.map((proverb) => [proverb.id, proverb]));
export const starters = starterIds.map((id) => proverbById.get(id)!);
export const byRegion = new Map(route.map((region) => [region, proverbs.filter((entry) => entry.region === region)]));
export const finalRequired = 6;

export function owned(save: GameSave): string[] {
  return save.collection?.proverbs ?? Object.keys(save.mastery).filter((id) => wasSolved(save.mastery[id]));
}

export function totalLearned(save: GameSave): number {
  return owned(save).filter((id) => proverbById.has(id)).length;
}

export function chapterProgress(save: GameSave, region: Region): number {
  const purse = new Set(owned(save));
  return (byRegion.get(region) ?? []).filter((proverb) => purse.has(proverb.id)).length;
}

export function hasCompleteCollection(save: GameSave): boolean {
  return Boolean(save.collection?.starter) && totalLearned(save) === proverbs.length;
}

export function chooseStarter(save: GameSave, id: string): GameSave {
  if (save.collection?.starter || !starters.some((item) => item.id === id)) return save;
  const known = owned(save).filter((entry) => proverbById.has(entry));
  return { ...save, started: true, collection: { starter: id, proverbs: [...new Set([...known, id])] } };
}

export function sceneKey(source: CollectionSource): string {
  return `collection-${source.id}`;
}

export function sourcesAt(save: GameSave, target: string): CollectionSource[] {
  const known = new Set(owned(save));
  return collection.filter((source) => source.target === target && !save.quests[sceneKey(source)] &&
    !known.has(source.proverb) && (!source.prerequisite || known.has(source.prerequisite)));
}

export function remainingSites(save: GameSave, region: Region): CollectionSource[] {
  const known = new Set(owned(save));
  const next = new Map<string, CollectionSource>();
  for (const source of collection) {
    if (source.region !== region || known.has(source.proverb) || (source.prerequisite && !known.has(source.prerequisite))) continue;
    if (!next.has(source.target)) next.set(source.target, source);
  }
  return [...next.values()];
}

export function collect(save: GameSave, source: CollectionSource, offering?: string, now = Date.now()): GameSave {
  const purse = save.collection;
  if (!purse?.starter || !sourcesAt(save, source.target).includes(source)) return save;
  if (source.kind === 'exchange' && (offering !== source.requires || !offering || !purse.proverbs.includes(offering))) {
    return offering && purse.proverbs.includes(offering)
      ? { ...save, mastery: recordAttempt(save.mastery, offering, 'context', false, now) }
      : save;
  }
  const id = source.proverb;
  const mastery = offering ? recordAttempt(save.mastery, offering, 'context', true, now) : save.mastery;
  return {
    ...save,
    collection: { ...purse, proverbs: [...purse.proverbs, id] },
    mastery: recordAttempt(mastery, id, 'recognition', true, now),
    xp: save.xp + 14 + (proverbById.get(id)?.difficulty ?? 1) * 3,
    coins: save.coins + (source.kind === 'exchange' ? 9 : 5),
    quests: { ...save.quests, [sceneKey(source)]: 1 },
  };
}

export interface BossBattle {
  trials: FinalTrial[];
  index: number;
  score: number;
  reply?: { chosen: string; correct: boolean };
}

export function startBoss(save: GameSave, now = Date.now()): BossBattle | undefined {
  if (!hasCompleteCollection(save)) return;
  const entries = new Map(finalTrials.map((trial) => [trial.answer, trial]));
  const candidates = proverbs.filter((entry) => entries.has(entry.id));
  const trials = prioritizeProverbs(candidates, save.mastery, now).map((entry) => entries.get(entry.id)!);
  return { trials, index: 0, score: 0 };
}

export function bossOutcome(battle: BossBattle): 'won' | 'lost' | 'active' {
  if (!battle.reply) return 'active';
  if (battle.score >= finalRequired) return 'won';
  const remaining = battle.trials.length - battle.index - 1;
  return battle.score + remaining < finalRequired ? 'lost' : 'active';
}

export function answerBoss(save: GameSave, battle: BossBattle, choice: string, now = Date.now()): { save: GameSave; battle: BossBattle } {
  const current = battle.trials[battle.index];
  if (!hasCompleteCollection(save) || !current || battle.reply || !owned(save).includes(choice)) return { save, battle };
  const correct = current.answer === choice;
  const nextBattle: BossBattle = { ...battle, score: battle.score + Number(correct), reply: { chosen: choice, correct } };
  const won = bossOutcome(nextBattle) === 'won' && !save.finished;
  return {
    battle: nextBattle,
    save: {
      ...save,
      mastery: recordAttempt(save.mastery, current.answer, 'context', correct, now),
      finished: save.finished || won,
      xp: save.xp + (correct ? 4 : 0) + (won ? 65 : 0),
      coins: save.coins + (won ? 50 : 0),
    },
  };
}

export function advanceBoss(battle: BossBattle): BossBattle {
  if (!battle.reply || bossOutcome(battle) !== 'active') return battle;
  return { ...battle, index: battle.index + 1, reply: undefined };
}
