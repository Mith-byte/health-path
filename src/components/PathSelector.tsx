import { useEffect, useRef, useState } from 'react'
import { DISEASE_PATHS } from '../data/paths'
import { shuffle } from '../engine/shuffle'
import { playSound } from '../engine/sound'
import PixelMark from './PixelMark'
import type { DiseasePath } from '../types/game'

function DoorArt({ number, opening }: { number: number; opening: boolean }) {
  return (
    <svg className={`door-art${opening ? ' door-opening' : ''}`} viewBox="0 0 100 100" aria-hidden="true" shapeRendering="crispEdges">
      <path fill="#102929" d="M20 8h60v4h8v8h4v68h4v8H4v-8h4V20h4v-8h8z" />
      <path fill="#527e72" d="M20 8h60v4h8v8h4v68h-8V24h-4v-8h-8v-4H28v4h-8v8h-4v64H8V20h4v-8h8z" />
      <path fill="#91aa8c" d="M20 8h60v4H20zM12 16h8v4h-8zM8 28h4v20H8zM88 28h4v20h-4z" />
      <path fill="#182f2d" d="M28 16h44v4h8v8h4v60H16V28h4v-8h8z" />
      <g className="door-panel">
        <path fill="#80563a" d="M28 20h44v4h8v64H20V28h4v-4h4z" />
        <path fill="#b9824c" d="M28 24h40v4h8v56H24V32h4z" />
        <path fill="#96673f" d="M36 28h4v56h-4zM56 28h4v56h-4zM24 48h52v4H24zM24 72h52v4H24z" />
        <path fill="#e4b46c" d="M28 28h4v16h-4zM68 56h8v8h-8z" />
        <path fill="#433d30" d="M44 53h12v12H44zM46 49h8v4h-8z" />
        <path fill="#f2ce83" d="M46 55h8v8h-8z" />
        <path fill="#624830" d="M49 57h2v4h-2z" />
      </g>
      <path fill="#3c655a" d="M8 88h84v4H8z" />
      <path fill="#142c2b" d="M34 79h32v17H34z" />
      <text x="50" y="92" textAnchor="middle" fill="#f4d59a" fontSize="12" fontFamily="monospace" fontWeight="bold">{number}</text>
    </svg>
  )
}

export default function PathSelector({ onSelect }: { onSelect: (path: DiseasePath) => void }) {
  const [doors, setDoors] = useState(() => shuffle(DISEASE_PATHS))
  const [opening, setOpening] = useState<number | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    if (timer.current !== null) clearTimeout(timer.current)
  }, [])

  function selectDoor(index: number) {
    if (timer.current !== null) return
    playSound('door')
    setOpening(index)
    setAnnouncement(`${index + 1} numaralı kapı açılıyor.`)
    timer.current = setTimeout(() => {
      timer.current = null
      onSelect(doors[index])
    }, 400)
  }

  function reshuffle() {
    if (timer.current !== null) clearTimeout(timer.current)
    timer.current = null
    setOpening(null)
    setDoors(shuffle(DISEASE_PATHS))
    setAnnouncement('Kapılar yeniden karıştırıldı.')
  }

  return (
    <main className="selector-shell">
      <header className="selector-header">
        <PixelMark className="pixel-emblem" />
        <div>
          <p className="club-label">Rotary / Rotaract</p>
          <h1>Health Path</h1>
          <p className="event-subtitle">Hastalıkların Tedavisi ve Önlenmesi Ayı</p>
        </div>
      </header>
      <section className="door-section" aria-label="Gizemli kapılar">
        <p className="selector-prompt">Bir kapı seç, şansına hangi patika çıkacak?</p>
        <div className="door-grid">
          {doors.map((_, index) => (
            <button
              className="door-button"
              key={index}
              type="button"
              aria-label={`${index + 1} numaralı kapıyı aç`}
              disabled={opening !== null}
              onClick={() => selectDoor(index)}
            >
              <DoorArt number={index + 1} opening={opening === index} />
            </button>
          ))}
        </div>
        <button className="reshuffle-button" type="button" onClick={reshuffle}>Kapıları Yeniden Karıştır</button>
        <p className="sr-only" role="status">{announcement}</p>
      </section>
    </main>
  )
}
