import { useEffect, useRef } from 'react'
import type { DiseasePath } from '../types/game'
import SummaryCard from './SummaryCard'
import { playSound } from '../engine/sound'
import './encounter.css'

type Props = {
  path: DiseasePath
  resistance: number
  choices: import('../types/game').ChoiceRecord[]
  defeated: boolean
  onRetry: () => void
  onReturn: () => void
}

function PixelWave({ resistance, threshold, accent, surface }: {
  resistance: number
  threshold: number
  accent: string
  surface: string
}) {
  const stable = resistance >= threshold
  const amplitude = stable ? 9 : 24
  const pixels = []
  for (let x = 0; x < 320; x += 4) {
    const height = Math.round((66 + Math.sin(x / 19) * amplitude + Math.sin(x / 9) * 5) / 4) * 4
    for (let y = height; y < 120; y += 4) {
      const color = y < height + 5 ? accent : y < height + 16 ? surface : '#285553'
      pixels.push(<rect key={`${x}-${y}`} x={x} y={y} width="4" height="4" fill={color} />)
    }
  }
  return (
    <svg className="encounter-wave" viewBox="0 0 320 120" shapeRendering="crispEdges" aria-hidden="true">
      <defs>
        <pattern id="wave-grid" width="16" height="16" patternUnits="userSpaceOnUse">
          <path fill="#ffffff" opacity=".1" d="M0 0h16v1H0zM0 0h1v16H0z" />
        </pattern>
      </defs>
      <path fill="#102929" d="M0 0h320v120H0z" />
      <path fill="url(#wave-grid)" d="M0 0h320v120H0z" />
      <path stroke={accent} strokeDasharray="4 4" opacity=".5" d="M0 64h320" />
      {pixels}
    </svg>
  )
}

export default function DiseaseEncounter({ path, resistance, choices, defeated, onRetry, onReturn }: Props) {
  const stable = resistance >= path.passThreshold
  const heading = useRef<HTMLHeadingElement>(null)
  const sounded = useRef(false)
  useEffect(() => {
    window.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
    if (!sounded.current) {
      sounded.current = true
      playSound(stable ? 'stable' : 'warning')
    }
  }, [stable])
  return (
    <main className={`encounter-shell${defeated ? ' encounter-defeated' : ''}`}>
      <section className="encounter-panel" style={{ borderColor: path.accentHex }}>
        <p className="club-label" style={{ color: path.accentHex }}>{defeated ? path.title : 'Dalga Karşılaşması'}</p>
        <h1 ref={heading} tabIndex={-1}>{defeated ? 'Direnç Tükendi' : path.title}</h1>
        <PixelWave resistance={resistance} threshold={path.passThreshold} accent={path.accentHex} surface={path.surfaceHex} />
        <h2 className="encounter-result" style={{ color: path.accentHex }}>
          {defeated ? 'Patika burada sona erdi' : stable ? 'Denge Sağlandı / Risk Hafifletildi' : 'Dalga Yükseldi — Tekrar Dene'}
        </h2>
        <p className="encounter-score">Direnç {resistance}/100</p>
        <div className="resistance-track" role="progressbar" aria-label="Son direnç" aria-valuemin={0} aria-valuemax={100} aria-valuenow={resistance}>
          <div style={{ width: `${resistance}%`, backgroundColor: path.accentHex }} />
        </div>
        <p className="score-explanation">Oyun içi denge eşiği {path.passThreshold} puandır. Bu puan sağlık durumunu ölçmez.</p>
        <aside className="warning-note">
          <h2>Önemli Bilgi</h2>
          <p>{path.earlyWarning}</p>
        </aside>
      </section>
      <SummaryCard path={path} resistance={resistance} stabilized={stable} defeated={defeated} choices={choices} onRetry={onRetry} onReturn={onReturn} />
    </main>
  )
}
