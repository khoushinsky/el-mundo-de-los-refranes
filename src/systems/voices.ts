export interface SpeechOptions {
  speaker?: string
  language?: 'es' | 'en'
}

interface VoiceProfile {
  slot: number
  pitch: number
  rate: number
}

const CHARACTERS = {
  ines: { slot: 0, pitch: 0.96, rate: 0.87 },
  luz: { slot: 1, pitch: 1.19, rate: 1.02 },
  nico: { slot: 2, pitch: 1.07, rate: 0.96 },
  tomas: { slot: 3, pitch: 0.84, rate: 0.98 },
  amalia: { slot: 4, pitch: 1.01, rate: 0.91 },
  jacinta: { slot: 5, pitch: 1.13, rate: 0.85 },
  elias: { slot: 6, pitch: 0.82, rate: 0.83 },
  marisol: { slot: 7, pitch: 1.10, rate: 0.99 },
  bruno: { slot: 8, pitch: 0.87, rate: 0.87 },
  celia: { slot: 9, pitch: 1.05, rate: 0.90 },
  rocio: { slot: 10, pitch: 1.14, rate: 0.94 },
  martin: { slot: 11, pitch: 0.91, rate: 0.84 },
  nerea: { slot: 12, pitch: 1.02, rate: 0.92 },
  violeta: { slot: 13, pitch: 1.16, rate: 0.88 },
  salvador: { slot: 14, pitch: 0.89, rate: 0.95 },
  ada: { slot: 15, pitch: 0.91, rate: 0.81 },
  'don-acacio': { slot: 18, pitch: 0.90, rate: 0.83 },
  aprendiz: { slot: 16, pitch: 1.04, rate: 0.93 },
  narrador: { slot: 17, pitch: 0.94, rate: 0.88 },
} satisfies Record<string, VoiceProfile>

type Character = keyof typeof CHARACTERS
const CHARACTER_IDS: Record<string, Character> = {
  'alba-mentor': 'ines',
  'alba-resident': 'nico',
  'alba-master': 'ines',
  'mercado-resident': 'tomas',
  'mercado-master': 'amalia',
  'bosque-resident': 'jacinta',
  'bosque-master': 'elias',
  'puerto-resident': 'marisol',
  'mercado-shop': 'marisol',
  'puerto-master': 'bruno',
  'valle-resident': 'celia',
  'valle-master': 'rocio',
  'sierra-resident': 'martin',
  'sierra-master': 'nerea',
  'mascaras-resident': 'violeta',
  'mascaras-master': 'salvador',
  'castillo-resident': 'luz',
  'castillo-master': 'don-acacio',
  'guardiana-ada': 'ada',
}
const NARRATOR = { slot: 0, pitch: 1, rate: 0.88 }

function speakerKey(speaker: string): string {
  return speaker.trim().toLocaleLowerCase('es').normalize('NFD').replace(/\p{M}/gu, '').replace(/\s+/g, '-')
}

export function profileFor(speaker?: string): VoiceProfile {
  if (!speaker?.trim()) return NARRATOR
  const character = voiceCharacter(speaker)
  if (Object.hasOwn(CHARACTERS, character)) return CHARACTERS[character as Character]

  let signature = 2166136261
  for (const code of character) signature = Math.imul(signature ^ (code.codePointAt(0) ?? 0), 16777619)
  const slot = signature >>> 0
  return { slot, pitch: (91 + slot % 25) / 100, rate: (86 + (slot >>> 5) % 16) / 100 }
}

export function voiceCharacter(speaker?: string): string {
  const key = speakerKey(speaker ?? 'Narrador')
  if (Object.hasOwn(CHARACTER_IDS, key)) return CHARACTER_IDS[key]
  return key.endsWith('-rival') ? 'luz' : key
}

export function voiceLineKey(phrase: string, language: 'es' | 'en', character: string): string {
  const line = phrase.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
  let signature = 2166136261
  for (const code of `${language}/${character}/${line}`) signature = Math.imul(signature ^ (code.codePointAt(0) ?? 0), 16777619)
  return (signature >>> 0).toString(16).padStart(8, '0')
}

const NOVELTY = /^(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|trinoids|whisper|wobble|zarvox)(?:\b|$)/i

function voiceFamily(voice: SpeechSynthesisVoice): string {
  return speakerKey(voice.name.replace(/^microsoft\s+/i, '').replace(/\s*\(.+$/, '').replace(/\b(?:natural|enhanced|premium|compact|standard|online)\b/gi, '')) || voice.voiceURI
}

function voiceQuality(voice: SpeechSynthesisVoice): number {
  const label = voice.name + ' ' + voice.voiceURI
  if (/premium|neural|natural/i.test(label)) return 3
  if (/enhanced|vocalizer|wavenet/i.test(label)) return 2
  return /compact/i.test(label) ? 0 : 1
}

export function chooseVoice(
  voices: readonly SpeechSynthesisVoice[],
  options: SpeechOptions = {},
  online = true,
): SpeechSynthesisVoice | undefined {
  const language = options.language ?? 'es'
  const matches = voices.filter((voice) => voice.lang.toLowerCase().split(/[-_]/)[0] === language)
  const eligible = matches.filter((voice) => (voice.localService || online) && !NOVELTY.test(voice.name))
  const local = eligible.filter((voice) => voice.localService)
  const candidates = local.length ? local : eligible
  const ranked = [...candidates].sort((first, second) => voiceQuality(second) - voiceQuality(first) || Number(second.default) - Number(first.default))
  const distinct = new Map<string, SpeechSynthesisVoice>()
  for (const voice of ranked) {
    const family = voiceFamily(voice)
    if (!distinct.has(family)) distinct.set(family, voice)
  }
  const ordered = [...distinct.entries()].sort(([first], [second]) => first.localeCompare(second, 'en')).map(([, voice]) => voice)
  if (!ordered.length) return undefined
  if (!options.speaker?.trim()) return ordered.find((voice) => voice.default) ?? ordered[0]
  return ordered[profileFor(options.speaker).slot % ordered.length]
}
