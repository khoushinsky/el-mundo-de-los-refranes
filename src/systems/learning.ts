import type { Proverb } from './content'

export const SKILLS = ['recognition', 'comprehension', 'recall', 'reconstruction', 'context'] as const
export type Skill = (typeof SKILLS)[number]

export interface SkillProgress {
  attempts: number
  correct: number
  streak: number
  ease: number
  interval: number
  lastSeen: number
  due: number
}

export type ProverbMastery = Partial<Record<Skill, SkillProgress>>
export type Mastery = Record<string, ProverbMastery>

export const DAY = 24 * 60 * 60 * 1000
const FALLBACK_EASE = 2.4

export function recordAttempt(
  mastery: Mastery,
  id: string,
  skill: Skill,
  correct: boolean,
  now = Date.now(),
  assisted = false,
): Mastery {
  const known = mastery[id]
  const previous = known?.[skill]
  const previousEase = previous?.ease ?? FALLBACK_EASE
  const ease = Math.min(3.5, Math.max(1.3, previousEase + (correct ? (assisted ? -0.12 : 0.08) : -0.25)))
  const streak = correct ? (previous?.streak ?? 0) + (assisted ? 0 : 1) : 0
  let interval = 0.015
  if (correct && assisted) interval = 0.1
  if (correct && !assisted) {
    if (streak === 1) interval = 1
    else if (streak === 2) interval = 3
    else interval = Math.min(180, Math.round((previous?.interval ?? 3) * ease))
  }
  const progress: SkillProgress = {
    attempts: (previous?.attempts ?? 0) + 1,
    correct: (previous?.correct ?? 0) + Number(correct),
    streak,
    lastSeen: now,
    due: Math.round(now + interval * DAY),
    ease: Number(ease.toFixed(2)),
    interval,
  }
  return { ...mastery, [id]: { ...known, [skill]: progress } }
}

export function skillLevel(progress?: SkillProgress): number {
  if (!progress || progress.correct === 0) return 0
  if (progress.streak >= 3) return 3
  if (progress.streak >= 2) return 2
  return 1
}

export function masteryLevel(progress?: ProverbMastery): number {
  return SKILLS.reduce((total, skill) => total + skillLevel(progress?.[skill]), 0) / (SKILLS.length * 3)
}

export function wasSolved(progress?: ProverbMastery): boolean {
  return SKILLS.some((skill) => (progress?.[skill]?.correct ?? 0) > 0)
}

function urgency(proverb: Proverb, mastery: Mastery, now: number): number {
  const progress = mastery[proverb.id]
  if (!progress) return 4 - proverb.difficulty
  const skills = Object.values(progress)
  if (!skills.length) return 4 - proverb.difficulty

  const due = skills.filter((skill) => skill.due <= now)
  if (due.length) {
    return Math.max(...due.map((skill) => {
      const late = (now - skill.due) / DAY
      return 10 + Number(skill.streak === 0) * 5 + Math.min(5, late) + (1 - skill.correct / skill.attempts) * 2
    }))
  }

  const unsolved = skills.every((skill) => skill.correct === 0)
  if (unsolved) return 5
  return -2 - masteryLevel(progress)
}

export function prioritizeProverbs<T extends Proverb>(proverbs: readonly T[], mastery: Mastery, now = Date.now()): T[] {
  return [...proverbs].sort((first, second) => {
    const scheduled = urgency(second, mastery, now) - urgency(first, mastery, now)
    return scheduled || first.difficulty - second.difficulty
  })
}

export function levelFor(xp: number): number {
  return 1 + Math.floor((Math.sqrt(1 + 8 * Math.max(0, xp) / 45) - 1) / 2)
}

export function xpForLevel(level: number): number {
  return 45 * Math.max(0, level - 1) * Math.max(1, level) / 2
}
