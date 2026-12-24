import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import { DISEASE_PATHS } from '../data/paths'
import { shuffle } from '../engine/shuffle'
import { ensureAudioUnlocked, isMuted, playSound, startSelectorMusic, stopSelectorMusic } from '../engine/sound'
import PixelMark from './PixelMark'
import ClubLogo from './ClubLogo'
import SoundHeader from './SoundHeader'
import type { DiseasePath } from '../types/game'
import './selector.css'

function DoorArt({ number, opening }: { number: number; opening: boolean }) {
  return (
    <svg className={`door-art${opening ? ' door-opening' : ''}`} viewBox="0 0 100 100" aria-hidden="true" shapeRendering="crispEdges">
      <path fill="#102929" d="M20 8h60v4h8v8h4v68h4v8H4v-8h4V20h4v-8h8z" />
      <path fill="#527e72" d="M20 8h60v4h8v8h4v68h-8V24h-4v-8h-8v-4H28v4h-8v8h-4v64H8V20h4v-8h8z" />
      <path fill="#91aa8c" d="M20 8h60v4H20zM12 16h8v4h-8zM8 28h4v20H8z" />
      <path fill="#182f2d" d="M28 16h44v4h8v8h4v60H16V28h4v-8h8z" />
      <g className="door-panel">
        <path fill="#80563a" d="M28 20h44v4h8v64H20V28h4v-4h4z" />
        <path fill="#b9824c" d="M28 24h40v4h8v56H24V32h4z" />
        <path fill="#96673f" d="M36 28h4v56h-4zM56 28h4v56h-4zM24 72h52v4H24z" />
        <path fill="#e4b46c" d="M28 28h4v16h-4zM68 60h8v8h-8z" />
        <path fill="#493d2d" d="M40 32h20v4h4v4h4v20h-4v4h-4v4H40v-4h-4v-4h-4V40h4v-4h4z" />
        <path fill="#f2ce83" d="M40 36h20v4h4v20h-4v4H40v-4h-4V40h4z" />
        <path fill="#214844" d="M40 40h20v4h2v12h-4v4H42v-4h-4V44h2z" />
        <text x="50" y="55" textAnchor="middle" fill="#fff1b5" fontSize="14" fontFamily="monospace" fontWeight="bold">{number}</text>
      </g>
      <path fill="#3c655a" d="M8 88h84v4H8z" />
    </svg>
  )
}

function Compass() {
  return (
    <svg className="orbit-compass" viewBox="0 0 48 48" aria-hidden="true" shapeRendering="crispEdges">
      <path fill="#102929" d="M12 2h24v4h6v6h4v24h-4v6h-6v4H12v-4H6v-6H2V12h4V6h6z" />
      <path fill="#729385" d="M12 4h24v4h6v6h2v20h-4v6h-6v4H14v-4H8v-6H4V14h4V8h4z" />
      <path fill="#214844" d="M14 8h20v4h6v22h-6v6H14v-4H8V14h6z" />
      <path fill="#f2ce83" d="M22 10h4v10h4v4h8v4H28v4h-4v6h-4V28H10v-4h10v-4h2z" />
      <path fill="#b9824c" d="M24 14h2v10h-4v8h-2v-8h4z" />
    </svg>
  )
}

type Drag = { x: number; y: number; angle: number; moved: boolean; id: number }

export default function PathSelector({ onSelect }: { onSelect: (path: DiseasePath) => void }) {
  const [doors] = useState(() => shuffle(DISEASE_PATHS))
  const [opening, setOpening] = useState<number | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const [angle, setAngle] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [crestPulse, setCrestPulse] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const crestTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const doorSelecting = useRef(false)
  const orbit = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)
  const suppressClick = useRef(false)

  useEffect(() => () => {
    if (timer.current !== null) clearTimeout(timer.current)
    if (crestTimer.current !== null) clearTimeout(crestTimer.current)
    stopSelectorMusic()
  }, [])

  useEffect(() => {
    // Attempt immediately; gesture handlers retry inside the browser's activation window.
    startSelectorMusic()
    const unlockAndStart = () => { void ensureAudioUnlocked().then((unlocked) => { if (unlocked) startSelectorMusic() }) }
    const resumeWhenVisible = () => { if (document.visibilityState === 'visible') unlockAndStart() }
    document.addEventListener('pointerdown', unlockAndStart, true)
    document.addEventListener('touchstart', unlockAndStart, true)
    document.addEventListener('keydown', unlockAndStart, true)
    document.addEventListener('visibilitychange', resumeWhenVisible, true)
    return () => {
      document.removeEventListener('pointerdown', unlockAndStart, true)
      document.removeEventListener('touchstart', unlockAndStart, true)
      document.removeEventListener('keydown', unlockAndStart, true)
      document.removeEventListener('visibilitychange', resumeWhenVisible, true)
    }
  }, [])

  useEffect(() => { window.scrollTo(0, 0) }, [])

  async function selectDoor(index: number) {
    if (doorSelecting.current || timer.current !== null) return
    doorSelecting.current = true
    setOpening(index)
    const unlocked = await ensureAudioUnlocked()
    if (unlocked && !isMuted()) {
      startSelectorMusic()
      playSound('entry')
      await new Promise((resolve) => window.setTimeout(resolve, 220))
    }
    stopSelectorMusic()
    const position = index * 360 / doors.length - 90 + angle
    const radians = position * Math.PI / 180
    const walkX = `${35 * Math.cos(radians)}%`
    const walkY = `${35 * Math.sin(radians)}%`
    setAnnouncement(`${index + 1} numaralı kapı açılıyor.`)
    const runner = orbit.current?.querySelector<HTMLElement>('.orbit-runner')
    runner?.style.setProperty('--walk-x', walkX)
    runner?.style.setProperty('--walk-y', walkY)
    runner?.classList.add('is-walking')
    timer.current = setTimeout(() => {
      timer.current = null
      onSelect(doors[index])
    }, 460)
  }

  function pulseCrest() {
    if (crestTimer.current !== null) clearTimeout(crestTimer.current)
    setCrestPulse(true)
    crestTimer.current = setTimeout(() => setCrestPulse(false), 400)
  }

  function polarAngle(x: number, y: number) {
    const rect = orbit.current?.getBoundingClientRect()
    return rect ? Math.atan2(y - rect.top - rect.height / 2, x - rect.left - rect.width / 2) * 180 / Math.PI : 0
  }

  function beginDrag(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0 || opening !== null || doorSelecting.current) return
    suppressClick.current = false
    drag.current = { x: event.clientX, y: event.clientY, angle: polarAngle(event.clientX, event.clientY), moved: false, id: event.pointerId }
  }
  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current
    if (!current || current.id !== event.pointerId) return
    if (!current.moved && Math.hypot(event.clientX - current.x, event.clientY - current.y) < 9) return
    if (!current.moved) {
      current.moved = true
      setDragging(true)
      event.currentTarget.setPointerCapture(event.pointerId)
    }
    const next = polarAngle(event.clientX, event.clientY)
    const delta = ((next - current.angle + 540) % 360) - 180
    current.angle = next
    setAngle((value) => value + delta)
  }
  function endDrag() {
    if (drag.current?.moved) suppressClick.current = true
    drag.current = null
    setDragging(false)
  }

  return (
    <main className="selector-shell">
      <header className="selector-header">
        <ClubLogo className="selector-top-logo" />
      </header>
      <div className="selector-hero">
        <button type="button" className={`emblem-button${crestPulse ? ' crest-pulsing' : ''}`}
          aria-label="HP armasını canlandır" onClick={pulseCrest}>
          <PixelMark className="pixel-emblem" />
        </button>
        <h1>Health Path</h1>
      </div>
      <section className="door-section" aria-label="Gizemli kapılar">
        <p className="selector-prompt">Bir kapı seç, şansına hangi patika çıkacak?</p>
        <div ref={orbit} className={`door-orbit${dragging ? ' orbit-dragging' : ''}`}
          style={{ '--orbit-angle': `${angle}deg` } as CSSProperties}
          onPointerDown={beginDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag}
          onClickCapture={(event) => {
            if (suppressClick.current) {
              event.preventDefault()
              event.stopPropagation()
              suppressClick.current = false
            }
          }}>
          <div className="orbit-guide" aria-hidden="true" />
          <div className="orbit-center"><Compass /><span>Kapı Seç</span></div>
          <div className="orbit-runner" aria-hidden="true">
            <svg viewBox="0 0 32 44" shapeRendering="crispEdges">
              <path fill="#102929" d="M9 2h14v3h3v12h-3v4h5v5h2v8h-6v7h-8v-8h-4v8H6v-7H3v-9h3v-5h5v-4H8V5h1z" />
              <path fill="#f2ce83" d="M10 5h12v3h2v8h-3v3H11v-3H9V8h1z" />
              <path fill="#214844" d="M12 9h3v3h-3zM18 9h3v3h-3z" />
              <path fill="#70aeb2" d="M9 21h14v11H8V25h1z" />
              <path fill="#e4ac78" d="M6 32h8v4H6zM18 32h8v4h-8z" />
            </svg>
            <span className="runner-seal" />
          </div>
          <div className="orbit-rotor">
            {doors.map((_, index) => {
              const position = index * Math.PI * 2 / doors.length - Math.PI / 2
              return (
                <div className="orbit-slot" key={index} style={{ left: `${50 + 38 * Math.cos(position)}%`, top: `${50 + 38 * Math.sin(position)}%` }}>
                  <button className="door-button" type="button" aria-label={`${index + 1} numaralı kapıyı aç`}
                    disabled={opening !== null} onClick={() => selectDoor(index)}>
                    <span className="door-bob" style={{ animationDelay: `${index * -0.21}s` }}>
                      <DoorArt number={index + 1} opening={opening === index} />
                    </span>
                  </button>
                </div>
              )
            })}
          </div>
        </div>
        <div className="orbit-controls" aria-label="Kapıları döndür">
          <button className="reshuffle-button" type="button" disabled={opening !== null} onClick={() => setAngle((value) => value - 36)}>← Sola Döndür</button>
          <button className="reshuffle-button" type="button" disabled={opening !== null} onClick={() => setAngle((value) => value + 36)}>Sağa Döndür →</button>
          <SoundHeader inline iconOnly onUnmute={startSelectorMusic} />
        </div>
        <p className="sr-only" role="status">{announcement}</p>
      </section>
    </main>
  )
}
