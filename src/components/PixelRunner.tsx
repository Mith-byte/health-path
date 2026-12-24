import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { CSSProperties, MouseEvent, PointerEvent } from 'react'
import type { ChoiceRecord, GameState, Side } from '../types/game'
import { playSound } from '../engine/sound'
import SoundHeader from './SoundHeader'
import ClubLogo from './ClubLogo'
import './runner.css'

type Props = {
  state: GameState
  onChoose: (gateId: string, side: Side) => void
  onComplete: () => void
  onReturn: () => void
}

function RunnerScene({ resistance, surface, accent }: { resistance: number; surface: string; accent: string }) {
  const tired = resistance < 40
  return (
    <div className="scene-wrap" aria-hidden="true">
      <div className="ground-scroll">
        <svg width="100%" height="100%" shapeRendering="crispEdges">
          <defs>
            <pattern id="ground-tiles" width="96" height="96" patternUnits="userSpaceOnUse">
              <path fill={surface} d="M0 0h96v96H0z" />
              <path fill="#102929" opacity=".24" d="M0 0h96v2H0zM0 0h2v96H0zM12 36h8v4h-8zM66 72h12v4H66z" />
              <path fill="#102929" opacity=".4" d="M12 20h4v-4h6v4h4v8h-4v4h-8v-4h-4v-4h2zM60 52h4v-4h6v4h4v8h-4v4h-8v-4h-4v-4h2z" />
              <path fill="#ffffff" opacity=".1" d="M36 12h6v2h-6zM42 14h4v2h-4zM8 74h6v2H8zM82 38h8v2h-8z" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#ground-tiles)" />
        </svg>
      </div>
      <svg className="roadside-scenery" viewBox="0 0 360 800" preserveAspectRatio="none" shapeRendering="crispEdges">
        <defs>
          <pattern id="side-details" width="360" height="160" patternUnits="userSpaceOnUse">
            <g fill="#173c3b" opacity=".56">
              <path d="M18 30h5v-5h5v5h5v5h5v10h-5v5H18v-5h-5V35h5zM45 112h5v-5h6v5h4v10h-4v5H45v-5h-4v-8h4z" />
              <path d="M322 66h5v-5h6v5h5v10h-5v5h-11v-5h-4v-8h4zM294 132h5v-5h5v5h5v8h-5v5h-10v-5h-4v-6h4z" />
            </g>
            <g fill="#729385" opacity=".48">
              <path d="M6 12h3v22h-3zM28 12h3v22h-3zM3 18h31v3H3zM3 27h31v3H3z" />
              <path d="M326 114h3v22h-3zM348 114h3v22h-3zM323 120h31v3h-31zM323 129h31v3h-31z" />
            </g>
            <g fill="#b49a68" opacity=".42">
              <path d="M52 52h15v12H52zM55 55h9v6h-9zM58 64h3v8h-3z" />
              <path d="M294 20h15v12h-15zM297 23h9v6h-9zM300 32h3v8h-3z" />
            </g>
          </pattern>
        </defs>
        <g className="scenery-motion"><rect x="0" y="-160" width="360" height="960" fill="url(#side-details)" /></g>
      </svg>
      <div className="road-strip">
        <svg className="road-tiles" viewBox="0 0 320 800" preserveAspectRatio="none" shapeRendering="crispEdges">
          <defs>
            <pattern id="road-tiles" width="320" height="160" patternUnits="userSpaceOnUse">
              <path fill="#102929" opacity=".65" d="M104 0h112v24h8v32h-8v40h-8v32h8v32H104v-24h-8V96h8V56h8V24h-8z" />
              <path fill="#b49a68" d="M112 0h96v28h8v24h-8v40h-8v40h8v28h-96v-28h-8V96h8V56h8V28h-8z" />
              <path fill="#d5bb83" d="M120 0h80v28h8v24h-8v40h-8v40h8v28h-80v-28h-8V96h8V56h8V28h-8z" />
              <path fill="#a68c61" d="M132 16h12v4h-12zM172 42h16v4h-16zM140 72h8v4h-8zM120 108h16v4h-16zM168 136h12v4h-12z" />
              <path fill="#eee0ab" opacity=".65" d="M148 28h12v4h-12zM184 64h8v4h-8zM152 104h12v4h-12zM132 140h8v4h-8z" />
            </pattern>
          </defs>
          <g className="road-motion"><rect x="0" y="-160" width="320" height="960" fill="url(#road-tiles)" /></g>
        </svg>
      </div>
      <div className="runner-avatar">
        <svg viewBox="0 0 64 96" shapeRendering="crispEdges">
          <path fill="#102929" opacity=".55" d="M8 86h48v4H8zM16 90h32v4H16z" />
          <g className="avatar-body">
            <g className="avatar-bob">
              <path fill="#122a2a" d="M18 4h28v4h6v24h-4v8h-4v4h8v4h4v18h-8v10H16V58h-6V44h8v-8h-4V12h4z" />
              <path fill={accent} d="M18 8h28v4h4v8H14v-8h4zM16 20h6v10h-6z" />
              <path fill="#e4ac78" d="M22 20h24v12h-4v6H26v-4h-4z" />
              <path fill="#173c3b" d={tired ? 'M26 24h6v3h-6zM38 24h6v3h-6z' : 'M27 22h4v6h-4zM39 22h4v6h-4z'} />
              <g className="walk-arm-left"><path fill="#527e72" d="M12 44h8v12h-2v6h-8V48h2z" /><path fill="#e4ac78" d="M10 58h8v8h-8z" /></g>
              <g className="walk-arm-right"><path fill="#527e72" d="M44 44h8v4h4v14h-8v-6h-4z" /><path fill="#e4ac78" d="M48 58h8v8h-8z" /></g>
              <path fill={resistance >= 70 ? '#69c99a' : tired ? '#82949a' : '#70aeb2'} d="M20 40h24v6h6v18H14V48h6z" />
              <path fill="#e9c77e" d="M18 62h30v5H18z" />
              <g className="walk-leg-left"><path fill="#527e72" d="M18 68h14v12H16v-6h2z" /><path fill="#e4ac78" d="M14 80h18v6H14z" /></g>
              <g className="walk-leg-right"><path fill="#527e72" d="M34 68h12v12H34z" /><path fill="#e4ac78" d="M34 80h16v6H34z" /></g>
            </g>
          </g>
        </svg>
      </div>
      {resistance === 0 && <div className="defeat-flash" />}
    </div>
  )
}

export default function PixelRunner({ state, onChoose, onComplete, onReturn }: Props) {
  const path = state.activePath!
  const [feedback, setFeedback] = useState<ChoiceRecord | null>(null)
  const locked = useRef(false)
  const defeatAnimating = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pendingLast = useRef(false)
  const pointer = useRef<{ x: number; y: number } | null>(null)
  const swiped = useRef(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const gate = path.gates[state.gateIndex]
  const total = path.gates.length
  const critical = state.resistance > 0 && state.resistance < 30
  const defeated = state.status === 'defeated'

  useEffect(() => {
    window.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
    return () => { if (timer.current !== null) clearTimeout(timer.current) }
  }, [])

  const finishFeedback = useCallback(() => {
    if (!locked.current || defeatAnimating.current) return
    if (timer.current !== null) clearTimeout(timer.current)
    timer.current = null
    locked.current = false
    setFeedback(null)
    if (pendingLast.current) {
      pendingLast.current = false
      onComplete()
    }
  }, [onComplete])

  const choose = useCallback((side: Side) => {
    if (locked.current || !gate || state.status !== 'running') return
    locked.current = true
    const option = gate[side]
    const willDefeat = state.resistance + option.resistanceChange <= 0
    defeatAnimating.current = willDefeat
    playSound(option.resistanceChange >= 0 ? 'positive' : 'negative')
    setFeedback({ gateId: gate.id, side, label: option.label, delta: option.resistanceChange, note: option.feedback })
    onChoose(gate.id, side)
    pendingLast.current = willDefeat || state.gateIndex === total - 1
    timer.current = setTimeout(() => {
      defeatAnimating.current = false
      finishFeedback()
    }, willDefeat ? 1050 : 1500)
  }, [gate, state.status, state.resistance, state.gateIndex, total, onChoose, finishFeedback])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (locked.current && (event.key === 'Enter' || event.key === ' ') &&
        !(event.target instanceof Element && event.target.closest('button'))) {
        event.preventDefault()
        finishFeedback()
        return
      }
      if (event.repeat || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') || !gate || locked.current) return
      event.preventDefault()
      choose(event.key === 'ArrowLeft' ? 'left' : 'right')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [choose, gate, finishFeedback])

  function pointerDown(event: PointerEvent<HTMLElement>) {
    if (!event.isPrimary || event.button !== 0) return
    swiped.current = false
    pointer.current = { x: event.clientX, y: event.clientY }
  }
  function pointerUp(event: PointerEvent<HTMLElement>) {
    if (!event.isPrimary || !pointer.current) return
    const dx = event.clientX - pointer.current.x
    const dy = event.clientY - pointer.current.y
    pointer.current = null
    if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy)) {
      swiped.current = true
      choose(dx < 0 ? 'left' : 'right')
    }
  }
  function stageClick(event: MouseEvent<HTMLElement>) {
    if ((event.target as Element).closest('button')) return
    if (locked.current) { finishFeedback(); return }
    const bounds = event.currentTarget.getBoundingClientRect()
    choose(event.clientX - bounds.left < bounds.width / 2 ? 'left' : 'right')
  }

  if (!total) {
    return (
      <main className="runner-shell">
        <section className="empty-path">
          <h1>{path.title}</h1><p>Bu patikanın senaryosu hazırlanıyor.</p>
          <button className="reshuffle-button" type="button" onClick={onReturn}>Kapılara Dön</button>
        </section>
      </main>
    )
  }

  const spriteState = defeated ? 'Direnç Tükendi' : state.resistance < 40 ? 'Yorgun' : state.resistance < 70 ? 'Dengeli' : 'Dirençli'
  const step = Math.min(state.gateIndex + (feedback ? 0 : 1), total)
  return (
    <main className={`runner-shell runner-interaction${critical ? ' runner-critical' : ''}${defeated ? ' runner-defeated' : ''}`}
      style={{ backgroundColor: path.surfaceHex }}
      onPointerDown={pointerDown} onPointerUp={pointerUp} onPointerCancel={() => { pointer.current = null }}
      onClickCapture={(event) => {
        if (swiped.current) { event.preventDefault(); event.stopPropagation(); swiped.current = false }
      }} onClick={stageClick}>
      <RunnerScene resistance={state.resistance} surface={path.surfaceHex} accent={path.accentHex} />
      {(critical || defeated) && createPortal(
        <div className={`danger-edges${defeated ? ' danger-defeated' : ''}`} aria-hidden="true" />, document.body,
      )}
      <header className="runner-hud" style={{ borderColor: path.accentHex }}>
        <div className="runner-heading-row">
          <div><div className="runner-brand-line">
            <p className="club-label" style={{ color: path.accentHex }}>Health Path</p>
            <ClubLogo className="runner-club-logo" />
          </div>
            <h1 ref={heading} tabIndex={-1}>{path.title}</h1></div>
          <div className="runner-actions">
            <SoundHeader inline />
            <button className="reshuffle-button return-button" type="button" onClick={onReturn}>Kapılara Dön</button>
          </div>
        </div>
        <div className="hud-labels"><span>Adım {step}/{total}</span><span>Direnç {state.resistance}/100</span></div>
        <div className="resistance-track" role="progressbar" aria-label="Direnç" aria-valuemin={0} aria-valuemax={100} aria-valuenow={state.resistance}>
          <div style={{ width: `${state.resistance}%`, backgroundColor: critical || defeated ? '#ff8072' : path.accentHex }} />
        </div>
        {(critical || defeated) && <p className="critical-label" role="status">{defeated ? 'Direnç tükendi.' : 'Kritik direnç'}</p>}
      </header>
      <div className="avatar-caption">{spriteState}</div>
      <section className={`runner-stage${feedback ? feedback.delta < 0 ? ' feedback-negative' : ' feedback-positive' : ''}`}
        style={{ '--stage-accent': path.accentHex } as CSSProperties} aria-label="Karar alanı">
        {feedback && <span className={`delta-badge ${feedback.delta < 0 ? 'delta-negative' : 'delta-positive'}`}>
          {feedback.delta > 0 ? '+' : ''}{feedback.delta}</span>}
        {feedback ? (
          <div className="gate-feedback" role="status">
            <p className="feedback-title">{feedback.label}</p><p>{feedback.note}</p>
            {!defeated && <p className="feedback-hint">Devam etmek için dokun.</p>}
          </div>
        ) : gate && !defeated ? (
          <div className="gate-content">
            <h2>{gate.prompt}</h2>
            <div className="gate-options">
              {(['left', 'right'] as const).map((side) => (
                <button key={side} type="button" onClick={(event) => { event.stopPropagation(); choose(side) }}>
                  <span className="gate-direction">{side === 'left' ? '← Sol' : 'Sağ →'}</span>
                  <span>{gate[side].label}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </section>
      <p className="control-hint">Seçmek için dokun, yatay kaydır veya yön tuşlarını kullan.</p>
    </main>
  )
}
