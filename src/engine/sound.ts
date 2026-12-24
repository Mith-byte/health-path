export type SoundEffect = 'door' | 'entry' | 'positive' | 'negative' | 'stable' | 'warning'

const STORAGE_KEY = 'sifa-yolu-muted'
const melodies: Record<SoundEffect, { notes: number[]; length: number }> = {
  door: { notes: [392, 523.25, 659.25], length: 0.09 },
  entry: { notes: [523.25, 659.25], length: 0.105 },
  positive: { notes: [523.25, 659.25], length: 0.09 },
  negative: { notes: [392, 329.63], length: 0.11 },
  stable: { notes: [523.25, 659.25, 783.99, 1046.5], length: 0.12 },
  warning: { notes: [440, 349.23, 293.66], length: 0.13 },
}

let context: AudioContext | null = null
let master: GainNode | null = null
let muted: boolean | undefined
let selectorMusic: GainNode | null = null
let selectorTimer: ReturnType<typeof setTimeout> | null = null
let selectorNote = 0
let selectorGeneration = 0
let selectorStarting = false
let audioUnlockPromise: Promise<boolean> | null = null

export function isMuted(): boolean {
  if (muted === undefined) {
    try { muted = localStorage.getItem(STORAGE_KEY) === 'true' } catch { muted = false }
  }
  return muted
}

export function setMuted(value: boolean) {
  muted = value
  try { localStorage.setItem(STORAGE_KEY, String(value)) } catch { /* Tercih oturumda korunur. */ }
  if (context && master) {
    master.gain.setTargetAtTime(value ? 0 : 0.95, context.currentTime, 0.015)
  }
}

/** Tek paylaşılan kilit açma denemesi; kısıtlı tarayıcıda en geç 220 ms'de sonuçlanır. */
export function ensureAudioUnlocked(): Promise<boolean> {
  if (isMuted()) return Promise.resolve(false)
  if (context?.state === 'running') return Promise.resolve(true)
  if (audioUnlockPromise) return audioUnlockPromise

  let shared: Promise<boolean>
  const attempt = new Promise<boolean>((resolve) => {
    let settled = false
    const finish = (unlocked: boolean) => {
      if (settled) return
      settled = true
      window.clearTimeout(timeout)
      resolve(unlocked && !isMuted() && context?.state === 'running')
    }
    const timeout = window.setTimeout(() => finish(false), 220)
    try {
      if (!context) {
        const AudioContextClass = window.AudioContext ||
          (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        if (!AudioContextClass) { finish(false); return }
        context = new AudioContextClass()
        master = context.createGain()
        const limiter = context.createDynamicsCompressor()
        limiter.threshold.value = -9
        limiter.knee.value = 10
        limiter.ratio.value = 12
        limiter.attack.value = 0.003
        limiter.release.value = 0.14
        master.gain.value = 0.95
        master.connect(limiter)
        limiter.connect(context.destination)
      }
      if (context.state === 'running') { finish(true); return }
      void context.resume().then(() => finish(true), () => finish(false))
    } catch {
      finish(false)
    }
  })
  shared = attempt.finally(() => {
    if (audioUnlockPromise === shared) audioUnlockPromise = null
  })
  audioUnlockPromise = shared
  return shared
}

/** Geriye dönük sarmalayıcı; mevcut çağrılar aynı paylaşılan kilit açmayı kullanır. */
export async function unlockAudio(): Promise<void> {
  await ensureAudioUnlocked()
}

export function playSound(effect: SoundEffect) {
  if (isMuted()) return
  void unlockAudio().then(() => {
    if (isMuted() || !context || !master || context.state !== 'running') return
    const { notes, length } = melodies[effect]
    const start = context.currentTime + 0.01
    notes.forEach((frequency, index) => {
      const time = start + index * length
      const oscillator = context!.createOscillator()
      const envelope = context!.createGain()
      oscillator.type = 'triangle'
      oscillator.frequency.value = frequency
      envelope.gain.setValueAtTime(0.001, time)
      envelope.gain.exponentialRampToValueAtTime(0.09, time + 0.015)
      envelope.gain.exponentialRampToValueAtTime(0.001, time + length)
      oscillator.connect(envelope)
      envelope.connect(master!)
      oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect() }
      oscillator.start(time)
      oscillator.stop(time + length + 0.01)
    })
  }).catch(() => {
    // Ses hataları oyun akışını etkilemez.
  })
}

/** Yumuşak, döngüsel seçici ezgisi; yalnızca kullanıcı hareketinden sonra başlatılır. */
export function startSelectorMusic() {
  if (isMuted() || selectorTimer !== null || selectorMusic || selectorStarting) return
  selectorStarting = true
  const generation = ++selectorGeneration
  void ensureAudioUnlocked().then((unlocked) => {
    if (generation === selectorGeneration) selectorStarting = false
    if (!unlocked || generation !== selectorGeneration || isMuted() || !context || !master || context.state !== 'running') return
    selectorMusic = context.createGain()
    selectorMusic.gain.setValueAtTime(0.0001, context.currentTime)
    selectorMusic.gain.setTargetAtTime(0.34, context.currentTime, 0.25)
    selectorMusic.connect(master)
    selectorNote = 0
    const melody = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 783.99, 698.46]
    const bass = [130.81, 146.83, 174.61, 146.83]
    const playNext = () => {
      if (generation !== selectorGeneration || !context || !selectorMusic || isMuted()) return
      const now = context.currentTime
      const note = (frequency: number, type: OscillatorType, volume: number, duration: number) => {
        const oscillator = context!.createOscillator()
        const envelope = context!.createGain()
        oscillator.type = type
        oscillator.frequency.value = frequency
        envelope.gain.setValueAtTime(0.0001, now)
        envelope.gain.exponentialRampToValueAtTime(volume, now + 0.025)
        envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration)
        oscillator.connect(envelope)
        envelope.connect(selectorMusic!)
        oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect() }
        oscillator.start(now)
        oscillator.stop(now + duration + 0.02)
      }
      note(melody[selectorNote % melody.length], 'square', 0.055, 0.22)
      if (selectorNote % 2 === 0) note(bass[Math.floor(selectorNote / 2) % bass.length], 'triangle', 0.035, 0.36)
      selectorNote += 1
      selectorTimer = setTimeout(playNext, 380)
    }
    playNext()
  }).catch(() => {
    if (generation === selectorGeneration) selectorStarting = false
    /* Ses kullanılamadığında seçici sessiz devam eder. */
  })
}

export function stopSelectorMusic() {
  selectorGeneration += 1
  selectorStarting = false
  if (selectorTimer !== null) clearTimeout(selectorTimer)
  selectorTimer = null
  if (selectorMusic && context) {
    const fading = selectorMusic
    selectorMusic = null
    fading.gain.cancelScheduledValues(context.currentTime)
    fading.gain.setTargetAtTime(0.0001, context.currentTime, 0.035)
    window.setTimeout(() => { try { fading.disconnect() } catch { /* Zaten ayrıldı. */ } }, 220)
  }
}
