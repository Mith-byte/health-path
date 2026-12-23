import { useCallback, useEffect, useRef, useState } from 'react'
import type { MouseEvent, PointerEvent } from 'react'
import type { ChoiceRecord, GameState, Side } from '../types/game'
import { playSound } from '../engine/sound'
import './runner.css'

type Props = {
  state: GameState
  onChoose: (gateId: string, side: Side) => void
  onComplete: () => void
  onReturn: () => void
}

function RunnerScene({ resistance, surface, accent, progress }: { resistance: number; surface: string; accent: string; progress: number }) {
  const tired = resistance < 40
  const resilient = resistance >= 70
  return (
    <svg className="runner-scene" viewBox="0 0 320 164" shapeRendering="crispEdges" aria-hidden="true">
      <defs>
        <pattern id="scene-tiles" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M0 0h24v2H0zM0 0h2v24H0z" fill="#ffffff" opacity=".06" />
          <path d="M6 16h4v2H6zM18 6h3v2h-3z" fill="#ffffff" opacity=".1" />
        </pattern>
      </defs>
      <path fill={surface} d="M0 0h320v164H0z" />
      <path fill="#102929" opacity=".5" d="M116 0h88v16h12v20h-8v20h12v20h12v24h-8v20h12v20h12v24H72v-20h12v-20h12v-24H84V76h12V56h12V36h-8V16h16z" />
      <path fill="#f2d28a" opacity=".22" d="M124 0h72v20h12v16h-8v20h12v20h12v24h-8v20h12v20h12v24H80v-20h12v-20h12v-24H92V76h12V56h12V36h-8V20h16z" />
      <path fill="url(#scene-tiles)" d="M0 0h320v164H0z" />
      <g fill="#102929" opacity=".45">
        {[18, 54, 266, 298].map((x, i) => (
          <path key={x} transform={`translate(${x} ${[24, 94, 38, 110][i]})`} d="M4 12h4V8h4V4h4v4h4v4h4v8H0v-4h4zM10 20h4v6h-4z" />
        ))}
      </g>
      <g transform={`translate(136 ${3 + progress * 85}) scale(.75)`}>
        <path fill="#102929" opacity=".5" d="M8 86h48v4H8zM16 90h32v4H16z" />
        <g className="runner-sprite" transform={tired ? 'translate(4 6)' : undefined}>
          <path fill="#122a2a" d="M18 4h28v4h6v24h-4v8h-4v8h8v8h4v18h-8v12H34V74h-4v12H14v-8h4V58h-8V44h8v-8h-4V12h4z" />
          <path fill={accent} d="M18 8h28v4h4v8H14v-8h4zM16 20h6v10h-6z" />
          <path fill="#e4ac78" d="M22 20h24v12h-4v6H26v-4h-4z" />
          <path fill="#173c3b" d={tired ? 'M26 24h6v3h-6zM38 24h6v3h-6z' : 'M27 22h4v6h-4zM39 22h4v6h-4z'} />
          <path fill={resilient ? '#69c99a' : tired ? '#82949a' : '#70aeb2'} d="M20 40h24v6h6v18H14V48h6z" />
          <path fill="#e4ac78" d="M10 52h8v12h-8zM48 52h8v12h-8z" />
          <path fill="#e9c77e" d="M18 62h30v5H18z" />
          <path fill="#527e72" d="M20 68h12v12H18v-6h2zM34 68h12v12H34z" />
          <path fill="#e4ac78" d="M14 80h16v5H14zM36 80h14v5H36z" />
          {resilient && <path fill={accent} d="M48 40h12v4h4v12h-4v4h-4v4h-4v-4h-4z" />}
        </g>
      </g>
    </svg>
  )
}

export default function PixelRunner({ state, onChoose, onComplete, onReturn }: Props) {
  const path = state.activePath!
  const [feedback, setFeedback] = useState<ChoiceRecord | null>(null)
  const locked = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pendingLast = useRef(false)
  const pointer = useRef<{ x: number; y: number } | null>(null)
  const swiped = useRef(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const gate = path.gates[state.gateIndex]
  const total = path.gates.length

  useEffect(() => {
    heading.current?.focus()
    return () => {
      if (timer.current !== null) clearTimeout(timer.current)
    }
  }, [])

  const finishFeedback = useCallback(() => {
    if (!locked.current) return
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
    playSound(option.resistanceChange >= 0 ? 'positive' : 'negative')
    setFeedback({ gateId: gate.id, side, label: option.label, delta: option.resistanceChange, note: option.feedback })
    onChoose(gate.id, side)
    pendingLast.current = state.gateIndex === total - 1
    timer.current = setTimeout(finishFeedback, 1500)
  }, [gate, state.status, state.gateIndex, total, onChoose, finishFeedback])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (locked.current && (event.key === 'Enter' || event.key === ' ') &&
        !(event.target instanceof Element && event.target.closest('button'))) {
        event.preventDefault()
        finishFeedback()
        return
      }
      if (event.repeat || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return
      if (!gate || locked.current) return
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
    if (locked.current) {
      finishFeedback()
      return
    }
    const bounds = event.currentTarget.getBoundingClientRect()
    choose(event.clientX - bounds.left < bounds.width / 2 ? 'left' : 'right')
  }

  if (!total) {
    return (
      <main className="runner-shell">
        <section className="empty-path" style={{ borderColor: path.accentHex }}>
          <p className="club-label">Health Path</p>
          <h1 ref={heading} tabIndex={-1}>{path.title}</h1>
          <p>Bu patikanın senaryosu hazırlanıyor.</p>
          <p>Kapılara dönerek başka bir patika deneyebilirsin.</p>
          <button className="reshuffle-button" type="button" onClick={onReturn}>Kapılara Dön</button>
        </section>
      </main>
    )
  }

  const spriteState = state.resistance < 40 ? 'Yorgun' : state.resistance < 70 ? 'Dengeli' : 'Dirençli'
  const step = Math.min(state.gateIndex + (feedback ? 0 : 1), total)
  return (
    <main
      className="runner-shell runner-interaction"
      onPointerDown={pointerDown}
      onPointerUp={pointerUp}
      onPointerCancel={() => { pointer.current = null }}
      onClickCapture={(event) => {
        if (swiped.current) {
          event.preventDefault()
          event.stopPropagation()
          swiped.current = false
        }
      }}
      onClick={stageClick}
    >
      <header className="runner-hud" style={{ borderColor: path.accentHex }}>
        <div className="runner-heading-row">
          <div>
            <p className="club-label" style={{ color: path.accentHex }}>Health Path</p>
            <h1 ref={heading} tabIndex={-1}>{path.title}</h1>
          </div>
          <button className="reshuffle-button return-button" type="button" onClick={onReturn}>Kapılara Dön</button>
        </div>
        <div className="hud-labels">
          <span>Adım {step}/{total}</span>
          <span>Direnç {state.resistance}/100</span>
        </div>
        <div className="resistance-track" role="progressbar" aria-label="Direnç" aria-valuemin={0} aria-valuemax={100} aria-valuenow={state.resistance}>
          <div style={{ width: `${state.resistance}%`, backgroundColor: path.accentHex }} />
        </div>
      </header>
      <section
        className={`runner-stage${feedback ? feedback.delta < 0 ? ' feedback-negative' : ' feedback-positive' : ''}`}
        style={{ borderColor: path.accentHex }}
        aria-label="Karar alanı"
      >
        <div className="scene-wrap">
          <RunnerScene resistance={state.resistance} surface={path.surfaceHex} accent={path.accentHex} progress={state.gateIndex / total} />
          <span className="sprite-label">{spriteState}</span>
          {feedback && <span className={`delta-badge ${feedback.delta < 0 ? 'delta-negative' : 'delta-positive'}`}>{feedback.delta > 0 ? '+' : ''}{feedback.delta}</span>}
        </div>
        {feedback ? (
          <div className="gate-feedback" role="status">
            <p className="feedback-title">{feedback.label}</p>
            <p>{feedback.note}</p>
            <p className="feedback-hint">Devam etmek için dokun.</p>
          </div>
        ) : gate ? (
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
