import type { Settings } from './save'
import recordings from './recorded-voices.json'
import { chooseVoice, profileFor, voiceCharacter, voiceLineKey, type SpeechOptions as VoiceOptions } from './voices'

export type SpeechOptions = VoiceOptions & { onRecordingError?: () => void }

const RECORDED_LINES = new Set<string>(recordings)

export function recordedSpeech(phrase: string, options: SpeechOptions = {}): string | undefined {
  const language = options.language ?? 'es'
  const character = voiceCharacter(options.speaker)
  const keys = [character, 'lectura'].map((speaker) => voiceLineKey(phrase, language, speaker))
  const id = keys.find((key) => RECORDED_LINES.has(key))
  return id ? import.meta.env.BASE_URL + 'voices/' + id + '.mp3' : undefined
}

type Sound = 'step' | 'interact' | 'correct' | 'incorrect' | 'victory' | 'transition'
type SongName = 'alba' | 'mercado' | 'bosque' | 'puerto' | 'valle' | 'sierra' | 'mascaras' | 'castillo' | 'encounter' | 'duel' | 'victory'

interface Song {
  bpm: number
  wave: OscillatorType
  melody: readonly number[]
  bass: readonly number[]
  chords: readonly number[]
}

const SONGS: Record<SongName, Song> = {
  alba: {
    bpm: 102, wave: 'triangle',
    melody: [69, 72, 74, 0, 76, 74, 72, 0, 69, 67, 64, 67, 69, 0, 0, 0,
      72, 74, 76, 0, 79, 76, 74, 0, 72, 69, 67, 0, 69, 0, 0, 0],
    bass: [45, 48, 41, 43, 45, 48, 43, 45],
    chords: [57, 60, 53, 55, 57, 60, 55, 57],
  },
  mercado: {
    bpm: 137, wave: 'triangle',
    melody: [67, 0, 71, 71, 74, 0, 72, 71, 69, 0, 67, 0, 62, 0, 65, 66,
      67, 71, 74, 0, 76, 74, 72, 0, 69, 0, 72, 69, 67, 67, 0, 0],
    bass: [43, 43, 48, 50, 43, 47, 48, 43],
    chords: [55, 55, 60, 62, 55, 59, 60, 55],
  },
  bosque: {
    bpm: 77, wave: 'sine',
    melody: [76, 0, 79, 0, 81, 0, 0, 79, 74, 0, 0, 72, 71, 0, 0, 0,
      76, 0, 83, 0, 84, 0, 83, 0, 79, 0, 74, 0, 76, 0, 0, 0],
    bass: [40, 45, 38, 43, 40, 45, 43, 40],
    chords: [52, 57, 50, 55, 52, 57, 55, 52],
  },
  puerto: {
    bpm: 114, wave: 'triangle',
    melody: [74, 76, 78, 0, 81, 0, 78, 76, 74, 71, 69, 0, 76, 0, 74, 0,
      78, 76, 74, 0, 76, 78, 81, 0, 78, 76, 73, 0, 74, 0, 0, 0],
    bass: [50, 45, 43, 45, 50, 47, 45, 50],
    chords: [62, 57, 55, 57, 62, 59, 57, 62],
  },
  valle: {
    bpm: 94, wave: 'triangle',
    melody: [65, 69, 72, 0, 77, 76, 74, 0, 72, 69, 67, 0, 65, 0, 0, 64,
      65, 69, 74, 0, 77, 79, 77, 0, 74, 72, 69, 0, 65, 0, 0, 0],
    bass: [41, 46, 48, 41, 41, 46, 48, 41],
    chords: [53, 58, 60, 53, 53, 58, 60, 53],
  },
  sierra: {
    bpm: 89, wave: 'triangle',
    melody: [67, 0, 69, 70, 74, 0, 0, 77, 75, 74, 70, 0, 69, 0, 67, 0,
      70, 0, 74, 77, 79, 0, 0, 77, 75, 74, 70, 69, 67, 0, 0, 0],
    bass: [43, 38, 39, 43, 43, 46, 39, 43],
    chords: [55, 50, 51, 55, 55, 58, 51, 55],
  },
  mascaras: {
    bpm: 122, wave: 'square',
    melody: [68, 0, 71, 73, 76, 0, 73, 0, 71, 0, 68, 0, 70, 68, 64, 0,
      68, 0, 71, 76, 75, 0, 76, 0, 78, 0, 76, 73, 71, 68, 0, 0],
    bass: [44, 44, 47, 40, 44, 46, 47, 44],
    chords: [56, 56, 59, 52, 56, 58, 59, 56],
  },
  castillo: {
    bpm: 100, wave: 'triangle',
    melody: [72, 0, 75, 77, 79, 0, 0, 77, 79, 82, 84, 0, 82, 79, 77, 0,
      75, 0, 77, 79, 84, 0, 0, 82, 79, 0, 75, 77, 72, 0, 0, 0],
    bass: [48, 41, 43, 46, 48, 41, 43, 48],
    chords: [60, 53, 55, 58, 60, 53, 55, 60],
  },
  encounter: {
    bpm: 112, wave: 'triangle',
    melody: [69, 72, 0, 76, 74, 72, 0, 0, 67, 69, 0, 72, 67, 0, 0, 0],
    bass: [45, 43, 40, 45],
    chords: [57, 55, 52, 57],
  },
  duel: {
    bpm: 153, wave: 'square',
    melody: [69, 0, 69, 72, 76, 0, 74, 0, 72, 69, 67, 69, 71, 0, 74, 0,
      76, 0, 76, 79, 81, 0, 79, 0, 76, 74, 72, 71, 69, 0, 0, 0],
    bass: [45, 45, 43, 47, 45, 48, 43, 45],
    chords: [57, 57, 55, 59, 57, 60, 55, 57],
  },
  victory: {
    bpm: 112, wave: 'triangle',
    melody: [67, 72, 76, 79, 84, 0, 0, 0, 83, 79, 76, 0, 72, 0, 0, 0],
    bass: [48, 48, 43, 48],
    chords: [60, 60, 55, 60],
  },
}

const EFFECTS: Record<Sound, { notes: number[]; pace: number; wave: OscillatorType; volume: number }> = {
  step: { notes: [37], pace: 0.025, wave: 'triangle', volume: 0.065 },
  interact: { notes: [72, 77], pace: 0.055, wave: 'triangle', volume: 0.11 },
  correct: { notes: [72, 76, 79, 84], pace: 0.075, wave: 'triangle', volume: 0.22 },
  incorrect: { notes: [57, 55, 50], pace: 0.09, wave: 'triangle', volume: 0.19 },
  victory: { notes: [67, 72, 76, 79, 84], pace: 0.11, wave: 'triangle', volume: 0.21 },
  transition: { notes: [67, 72, 79], pace: 0.065, wave: 'sine', volume: 0.10 },
}

function songFor(theme: string): SongName {
  const region = theme.split('-')[0]
  return Object.hasOwn(SONGS, region) ? region as SongName : 'alba'
}

function frequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

class GameAudio {
  private audio: AudioContext | null = null
  private musicGain: GainNode | null = null
  private effectsGain: GainNode | null = null
  private utterance: SpeechSynthesisUtterance | null = null
  private clip: HTMLAudioElement | null = null
  private volumes = { music: 0.22, sfx: 0.48, speech: 0.85 }
  private songName: SongName = 'alba'
  private timer: number | undefined
  private nextNote = 0
  private step = 0
  private paused = false
  private hasVisibilityListener = false

  configure(settings: Pick<Settings, 'music' | 'sfx' | 'speech'>): void {
    if (this.volumes.speech && !settings.speech) this.stopSpeech()
    this.volumes = { music: settings.music, sfx: settings.sfx, speech: settings.speech }
    if (this.clip) this.clip.volume = settings.speech
    const time = this.audio?.currentTime ?? 0
    this.musicGain?.gain.setTargetAtTime(this.volumes.music * 0.36, time, 0.04)
    this.effectsGain?.gain.setTargetAtTime(this.volumes.sfx, time, 0.02)
    if (!this.volumes.music) this.stopScheduler()
    else this.startScheduler()
  }

  async unlock(): Promise<void> {
    if (typeof window === 'undefined') return
    window.speechSynthesis?.getVoices()
    try {
      if (!this.audio) {
        const Constructor = window.AudioContext
          ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        if (!Constructor) return
        const audio = new Constructor()
        const master = audio.createDynamicsCompressor()
        const music = audio.createGain()
        const effects = audio.createGain()
        music.gain.value = this.volumes.music * 0.36
        effects.gain.value = this.volumes.sfx
        music.connect(master)
        effects.connect(master)
        master.connect(audio.destination)
        this.audio = audio
        this.musicGain = music
        this.effectsGain = effects
      }
      if (!this.hasVisibilityListener) {
        document.addEventListener('visibilitychange', () => {
          if (document.hidden) {
            this.stopScheduler()
            this.stopSpeech()
          } else {
            this.startScheduler()
          }
        })
        this.hasVisibilityListener = true
      }
      if (this.audio.state !== 'running') await this.audio.resume()
      this.startScheduler()
    } catch {
      // Another user gesture can retry when the browser blocks the audio context.
    }
  }

  theme(name: string): void {
    const song = songFor(name)
    if (song === this.songName) return
    this.songName = song
    this.step = 0
    this.nextNote = this.audio ? this.audio.currentTime + 0.08 : 0
  }

  play(sound: Sound): void {
    const audio = this.audio
    if (!audio || audio.state !== 'running' || !this.effectsGain || this.volumes.sfx === 0) return
    const effect = EFFECTS[sound]
    if (sound === 'step' && document.hidden) return
    effect.notes.forEach((note, index) => {
      this.tone(note, audio.currentTime + index * effect.pace, effect.pace * 1.55, effect.volume, effect.wave, this.effectsGain)
    })
  }

  canSpeak(options: SpeechOptions = {}, phrase?: string): boolean {
    if (!this.volumes.speech || typeof window === 'undefined') return false
    if (phrase && recordedSpeech(phrase, options)) return typeof window.Audio === 'function'
    return this.voiceFor(options) !== undefined
  }

  speak(phrase: string, options: SpeechOptions = {}): boolean {
    if (!this.volumes.speech || !phrase.trim()) return false
    const url = recordedSpeech(phrase, options)
    if (!url) return this.speakOnDevice(phrase, options)
    if (typeof window === 'undefined' || !window.Audio) return false

    this.stopSpeech()
    try {
      const clip = new window.Audio(url)
      clip.volume = this.volumes.speech
      const release = () => {
        if (this.clip !== clip) return false
        this.clip = null
        return true
      }
      const failed = () => {
        if (release()) options.onRecordingError?.()
      }
      clip.onended = release
      clip.onerror = failed
      this.clip = clip
      void clip.play().catch(failed)
      return true
    } catch {
      this.clip = null
      return false
    }
  }

  private speakOnDevice(phrase: string, options: SpeechOptions): boolean {
    const voice = this.voiceFor(options)
    if (!voice) return false

    try {
      this.stopSpeech()
      const reading = new window.SpeechSynthesisUtterance(phrase)
      const profile = profileFor(options.speaker)
      reading.voice = voice
      reading.lang = voice.lang
      reading.rate = profile.rate
      reading.pitch = profile.pitch
      reading.volume = this.volumes.speech
      const release = () => {
        if (this.utterance === reading) this.utterance = null
      }
      reading.onend = release
      reading.onerror = release
      this.utterance = reading
      window.speechSynthesis.speak(reading)
      return true
    } catch {
      this.utterance = null
      return false
    }
  }

  stopSpeech(): void {
    this.utterance = null
    const clip = this.clip
    this.clip = null
    clip?.pause()
    if (typeof window !== 'undefined') window.speechSynthesis?.cancel()
  }

  pause(): void {
    this.paused = true
    this.stopScheduler()
    this.stopSpeech()
  }

  resume(): void {
    this.paused = false
    this.startScheduler()
  }

  private voiceFor(options: SpeechOptions): SpeechSynthesisVoice | undefined {
    if (typeof window === 'undefined' || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return undefined
    return chooseVoice(window.speechSynthesis.getVoices(), options, window.navigator.onLine)
  }

  private startScheduler(): void {
    if (!this.audio || this.audio.state !== 'running' || this.paused || document.hidden
      || this.timer !== undefined || !this.volumes.music) return
    this.nextNote = this.audio.currentTime + 0.04
    this.schedule()
    this.timer = window.setInterval(() => this.schedule(), 75)
  }

  private stopScheduler(): void {
    if (this.timer !== undefined) {
      window.clearInterval(this.timer)
      this.timer = undefined
    }
  }

  private schedule(): void {
    const audio = this.audio
    if (!audio || !this.musicGain) return
    const song = SONGS[this.songName]
    const beat = 30 / song.bpm
    if (this.nextNote < audio.currentTime - 0.05) this.nextNote = audio.currentTime + 0.04
    while (this.nextNote < audio.currentTime + 0.16) {
      const bar = Math.floor(this.step / 4)
      const position = this.step % 4
      const note = song.melody[this.step]
      const long = song.melody[(this.step + 1) % song.melody.length] === 0
      if (note) this.tone(note, this.nextNote, beat * (long ? 1.8 : 1), song.wave === 'square' ? 0.13 : 0.24, song.wave, this.musicGain)
      if (position === 0 || position === 2) {
        this.tone(song.bass[bar] + Number(position === 2) * 7, this.nextNote, beat * 1.7, 0.21, 'triangle', this.musicGain)
      }
      if (position === 1 || position === 3) {
        const chord = song.chords[bar] + (position === 1 ? 7 : 12)
        this.tone(chord, this.nextNote, beat * 0.75, 0.086, 'sine', this.musicGain)
      }
      this.step = (this.step + 1) % song.melody.length
      this.nextNote += beat
    }
  }

  private tone(
    midi: number,
    time: number,
    duration: number,
    amount: number,
    wave: OscillatorType,
    output: AudioNode | null,
  ): void {
    if (!this.audio || !output) return
    const oscillator = this.audio.createOscillator()
    const envelope = this.audio.createGain()
    oscillator.type = wave
    oscillator.frequency.value = frequency(midi)
    envelope.gain.setValueAtTime(0.0001, time)
    envelope.gain.exponentialRampToValueAtTime(amount, time + Math.min(0.012, duration * 0.3))
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration)
    oscillator.connect(envelope)
    envelope.connect(output)
    oscillator.start(time)
    oscillator.stop(time + duration + 0.01)
    oscillator.onended = () => {
      oscillator.disconnect()
      envelope.disconnect()
    }
  }
}

export const gameAudio = new GameAudio()
