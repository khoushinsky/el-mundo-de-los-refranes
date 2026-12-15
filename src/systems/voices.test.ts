import { afterEach, describe, expect, it, vi } from 'vitest'
import { bossInvitation, bossName, firstLesson } from '../game/collectionStory'
import { gameAudio, recordedSpeech } from './audio'
import { chooseVoice, profileFor } from './voices'

function voice(name: string, lang: string, localService = true, preferred = false): SpeechSynthesisVoice {
  return { voiceURI: name, name, lang, localService, default: preferred }
}

class MockUtterance {
  voice: SpeechSynthesisVoice | null = null
  lang = 'en-US'
  rate = 1
  pitch = 1
  volume = 1
  onend = null
  onerror = null
  text: string

  constructor(text: string) {
    this.text = text
  }
}

function host(voices: SpeechSynthesisVoice[], onLine = true) {
  const synthesis = { getVoices: vi.fn(() => voices), speak: vi.fn<(utterance: MockUtterance) => void>(), cancel: vi.fn() }
  vi.stubGlobal('window', { speechSynthesis: synthesis, SpeechSynthesisUtterance: MockUtterance, navigator: { onLine } })
  return synthesis
}

afterEach(() => {
  vi.unstubAllGlobals()
  gameAudio.configure({ music: 0.22, sfx: 0.48, speech: 0.85 })
})

describe('character voices', () => {
  it('keeps voice assignments distinct and stable for recurring characters', () => {
    const voces = [voice('voz A', 'es-ES'), voice('voz B', 'es-MX'), voice('voz C', 'es-US')]
    const ines = chooseVoice(voces, { speaker: 'Inés' })
    const luz = chooseVoice(voces, { speaker: 'Luz' })
    const nico = chooseVoice(voces, { speaker: 'Nico' })
    expect(new Set([ines, luz, nico]).size).toBe(3)
    expect(chooseVoice([...voces].reverse(), { speaker: 'alba-mentor' })).toBe(ines)
    expect(profileFor('castillo-master')).toEqual(profileFor('Don Acacio'))
    expect(profileFor('mascaras-rival')).toEqual(profileFor('Luz'))
    expect(profileFor('Nicolás')).toEqual(profileFor('Nicolas'))
  })

  it('prefers matching local voices and makes English explicit', () => {
    const localSpanish = voice('local Spanish', 'es_MX')
    const remoteSpanish = voice('remote Spanish', 'es-ES', false, true)
    const english = voice('local English', 'en-GB', true, true)
    expect(chooseVoice([english, remoteSpanish, localSpanish])).toBe(localSpanish)
    expect(chooseVoice([english, remoteSpanish, localSpanish], { language: 'en', speaker: 'Aprendiz' })).toBe(english)
    expect(chooseVoice([english, remoteSpanish], {}, false)).toBeUndefined()
    expect(chooseVoice([remoteSpanish], {}, true)).toBe(remoteSpanish)
    expect(chooseVoice([english])).toBeUndefined()
  })

  it('skips novelty voices and keeps the best recording of each device voice family', () => {
    const compact = voice('Mónica', 'es-ES', true, true)
    const premium = voice('Mónica (Premium)', 'es-ES')
    const paulina = voice('Paulina', 'es-MX')
    const novelty = voice('Grandma (Spanish (Mexico))', 'es-MX')
    const options = [compact, novelty, paulina, premium]
    expect(chooseVoice(options, { speaker: 'Inés' })).toBe(premium)
    expect(chooseVoice(options, { speaker: 'Luz' })).toBe(paulina)
    expect(chooseVoice([novelty])).toBeUndefined()
  })

  it('uses different pitches and tempos even with a single installed Spanish voice', () => {
    const synthesis = host([voice('voz local', 'es-AR')])
    gameAudio.configure({ music: 0, sfx: 0, speech: 0.43 })
    expect(gameAudio.speak('Buenas tardes.', { speaker: 'Inés' })).toBe(true)
    expect(gameAudio.speak('Buenas tardes.', { speaker: 'Luz' })).toBe(true)

    const [ines] = synthesis.speak.mock.calls[0]
    const [luz] = synthesis.speak.mock.calls[1]
    expect(ines.voice).toBe(luz.voice)
    expect(ines.lang).toBe('es-AR')
    expect(ines.volume).toBe(0.43)
    expect(ines.pitch).not.toBe(luz.pitch)
    expect(ines.rate).not.toBe(luz.rate)
    expect(synthesis.cancel).toHaveBeenCalledTimes(2)
  })

  it('plays selected English text and preserves Spanish as the default', () => {
    const synthesis = host([voice('voz local', 'es-MX'), voice('English', 'en-US')])
    expect(gameAudio.speak('Greed bursts the sack.', { speaker: 'Aprendiz', language: 'en' })).toBe(true)
    expect(gameAudio.speak('Estoy probando la voz del dispositivo.')).toBe(true)
    expect(synthesis.speak.mock.calls.map(([reading]) => [reading.text, reading.lang])).toEqual([
      ['Greed bursts the sack.', 'en-US'],
      ['Estoy probando la voz del dispositivo.', 'es-MX'],
    ])
  })

  it('binds the preview lines to the dialogue recordings even when a device voice is available', () => {
    const synthesis = host([voice('voz local', 'es-MX')])
    expect(recordedSpeech(firstLesson.es, { speaker: 'Inés' })).toMatch(/\/voices\/d226f044\.mp3$/)
    expect(recordedSpeech(bossInvitation.es, { speaker: bossName })).toMatch(/\/voices\/8516853a\.mp3$/)
    expect(gameAudio.speak(firstLesson.es, { speaker: 'Inés' })).toBe(false)
    expect(synthesis.speak).not.toHaveBeenCalled()
  })

  it('handles no voice, muted speech, and a browser refusing playback', () => {
    const synthesis = host([voice('English', 'en-US')])
    expect(gameAudio.canSpeak()).toBe(false)
    expect(gameAudio.speak('Hola.')).toBe(false)
    expect(gameAudio.canSpeak({ language: 'en' })).toBe(true)
    synthesis.speak.mockImplementationOnce(() => { throw new Error('Playback failed') })
    expect(gameAudio.speak('Hello.', { language: 'en' })).toBe(false)
    expect(gameAudio.speak('  ', { language: 'en' })).toBe(false)
    expect(synthesis.speak).toHaveBeenCalledTimes(1)

    gameAudio.configure({ music: 1, sfx: 1, speech: 0 })
    expect(synthesis.cancel).toHaveBeenCalledTimes(2)
    expect(gameAudio.canSpeak({ language: 'en' })).toBe(false)
    expect(gameAudio.speak('Hello.', { language: 'en' })).toBe(false)
    gameAudio.stopSpeech()
    expect(synthesis.cancel).toHaveBeenCalledTimes(3)
  })
})
