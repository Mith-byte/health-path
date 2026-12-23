export type SoundEffect = 'door' | 'positive' | 'negative' | 'stable' | 'warning'

const STORAGE_KEY = 'sifa-yolu-muted'
const melodies: Record<SoundEffect, { notes: number[]; length: number }> = {
  door: { notes: [392, 523.25, 659.25], length: 0.09 },
  positive: { notes: [523.25, 659.25], length: 0.09 },
  negative: { notes: [392, 329.63], length: 0.11 },
  stable: { notes: [523.25, 659.25, 783.99, 1046.5], length: 0.12 },
  warning: { notes: [440, 349.23, 293.66], length: 0.13 },
}

let context: AudioContext | null = null
let master: GainNode | null = null
let muted: boolean | undefined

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
    master.gain.setTargetAtTime(value ? 0 : 0.7, context.currentTime, 0.015)
  }
}

/** Tarayıcı izin verirse ilk kullanıcı hareketinde ses bağlamını açar. */
export async function unlockAudio(): Promise<void> {
  if (isMuted()) return
  try {
    if (!context) {
      const AudioContextClass = window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioContextClass) return
      context = new AudioContextClass()
      master = context.createGain()
      master.gain.value = 0.7
      master.connect(context.destination)
    }
    if (context.state === 'suspended') await context.resume()
  } catch {
    // Ses kullanılamadığında oyun sessiz devam eder.
  }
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
      envelope.gain.exponentialRampToValueAtTime(0.055, time + 0.015)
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
