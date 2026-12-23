import { useState } from 'react'
import type { ChoiceRecord, DiseasePath } from '../types/game'

type Props = {
  path: DiseasePath
  resistance: number
  stabilized: boolean
  defeated: boolean
  choices: ChoiceRecord[]
  onRetry: () => void
  onReturn: () => void
}

async function copySummary(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Tarayıcı izin vermediyse yerel kopyalama yolunu dene.
  }
  const field = document.createElement('textarea')
  field.value = text
  field.readOnly = true
  field.style.position = 'fixed'
  field.style.top = '0'
  field.style.fontSize = '16px'
  field.style.opacity = '0'
  const previousFocus = document.activeElement
  document.body.appendChild(field)
  let copied = false
  try {
    field.focus()
    field.select()
    field.setSelectionRange(0, field.value.length)
    copied = document.execCommand('copy')
  } catch {
    // Elle kopyalama sunulur.
  } finally {
    field.remove()
    if (previousFocus instanceof HTMLElement) previousFocus.focus()
  }
  return copied
}

export default function SummaryCard({ path, resistance, stabilized, defeated, choices, onRetry, onReturn }: Props) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'manual'>('idle')
  const lowest = [...choices].sort((a, b) => a.delta - b.delta).slice(0, 2)
  const shareText = [
    'Health Path',
    path.title,
    `Direnç puanım ${resistance}/100.`,
    defeated ? 'Oyun içi direnç tükendi.' : stabilized ? 'Oyun içi denge sağlandı.' : 'Oyun içi dalga yükseldi.',
    'Hastalıkların Tedavisi ve Önlenmesi Ayı',
    'Bilgilendirme amaçlı simülasyondur; tıbbi tanı veya tedavi yerine geçmez.',
  ].join('\n')

  async function handleCopy() {
    setCopyState(await copySummary(shareText) ? 'copied' : 'manual')
  }

  return (
    <section className="summary-card">
      <h2>Patika Özeti</h2>
      <p>En düşük puanlı seçimlerin</p>
      <ol className="choice-list">
        {lowest.map((choice) => (
          <li key={choice.gateId}>
            <div className="choice-heading">
              <strong>{choice.label}</strong>
              <span>{choice.delta > 0 ? '+' : ''}{choice.delta}</span>
            </div>
            <p>{choice.note}</p>
          </li>
        ))}
      </ol>
      <div className="summary-actions">
        <button className="reshuffle-button" type="button" onClick={() => void handleCopy()}>Özeti Kopyala</button>
        <button className="reshuffle-button" type="button" onClick={onRetry}>Patikayı Tekrar Dene</button>
        <button className="reshuffle-button" type="button" onClick={onReturn}>Yeni Kapı Seç (Karıştır)</button>
      </div>
      <p className="copy-status" role="status">{copyState === 'copied' ? 'Özet kopyalandı!' : copyState === 'manual' ? 'Kopyalanamadı, metni seçip paylaşabilirsin.' : ''}</p>
      {copyState === 'manual' && <textarea className="manual-summary" aria-label="Kopyalanabilir özet" readOnly value={shareText} onFocus={(event) => event.currentTarget.select()} />}
    </section>
  )
}
