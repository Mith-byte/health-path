import { useEffect, useState } from 'react'
import type { DiseasePath } from '../types/game'
import PixelMark from './PixelMark'
import './entry-loader.css'

const DURATION = 1050
const SKIP_AFTER = 300
const SEGMENTS = 12

export default function EntryLoader({ path, onComplete }: { path: DiseasePath; onComplete: () => void }) {
  const [elapsed, setElapsed] = useState(0)
  const canSkip = elapsed >= SKIP_AFTER
  const progress = Math.min(100, Math.round(elapsed / DURATION * 100))

  useEffect(() => {
    const start = performance.now()
    const interval = window.setInterval(() => {
      const time = Math.min(DURATION, performance.now() - start)
      setElapsed(time)
      if (time >= DURATION) {
        window.clearInterval(interval)
        onComplete()
      }
    }, 40)
    return () => window.clearInterval(interval)
  }, [onComplete])

  return (
    <main className="entry-shell">
      <section className="entry-panel" style={{ borderColor: path.accentHex, backgroundColor: path.surfaceHex }}
        onClick={() => { if (canSkip) onComplete() }}>
        <PixelMark className="entry-mark" />
        <p className="club-label" style={{ color: path.accentHex }}>Health Path</p>
        <h1>{path.title}</h1>
        <p role="status">Kapı açıldı. Patika hazırlanıyor…</p>
        <div className="entry-meter" role="progressbar" aria-label="Patika yükleniyor"
          aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
          {Array.from({ length: SEGMENTS }, (_, index) => (
            <span key={index} style={{ backgroundColor: index < Math.ceil(progress / 100 * SEGMENTS) ? path.accentHex : undefined }} />
          ))}
        </div>
        <p className="entry-hint">Geçmek için dokunabilirsin.</p>
        <button className="reshuffle-button" type="button" disabled={!canSkip}
          onClick={(event) => { event.stopPropagation(); onComplete() }}>Geç</button>
      </section>
    </main>
  )
}
