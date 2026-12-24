import { useEffect, useState } from 'react'
import { isMuted, setMuted, unlockAudio } from '../engine/sound'
import type { MouseEvent } from 'react'

export default function SoundHeader({ inline = false, iconOnly = false, onUnmute }: { inline?: boolean; iconOnly?: boolean; onUnmute?: () => void }) {
  const [muted, updateMuted] = useState(isMuted)
  useEffect(() => {
    const unlock = () => { void unlockAudio() }
    document.addEventListener('pointerup', unlock, true)
    document.addEventListener('touchend', unlock, true)
    document.addEventListener('keydown', unlock, true)
    return () => {
      document.removeEventListener('pointerup', unlock, true)
      document.removeEventListener('touchend', unlock, true)
      document.removeEventListener('keydown', unlock, true)
    }
  }, [])

  function toggle(_event: MouseEvent<HTMLButtonElement>) {
    const next = !muted
    setMuted(next)
    updateMuted(next)
    if (!next) { void unlockAudio(); onUnmute?.() }
  }

  const Wrapper = inline ? 'div' : 'header'
  return (
    <Wrapper className={inline ? 'sound-inline' : 'app-toolbar'}>
      <div className={inline ? 'sound-inline-inner' : 'toolbar-inner'}>
        <button className={`sound-toggle${iconOnly ? ' sound-icon-only' : ''}`} type="button" aria-pressed={!muted}
          aria-label={muted ? 'Sesi aç' : 'Sesi kapat'} onClick={toggle}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" shapeRendering="crispEdges">
            <path fill="currentColor" d="M2 9h4l5-5h2v16h-2l-5-5H2z" />
            {muted
              ? <path fill="currentColor" d="M16 8h2v2h2V8h2v3h-2v2h2v3h-2v-2h-2v2h-2v-3h2v-3h-2z" />
              : <path fill="currentColor" d="M16 7h2v3h2v4h-2v3h-2v-4h2v-2h-2zM20 4h2v4h2v8h-2v4h-2v-4h2V8h-2z" />}
          </svg>
          {!iconOnly && (muted ? 'Ses Kapalı' : 'Ses Açık')}
        </button>
      </div>
    </Wrapper>
  )
}
