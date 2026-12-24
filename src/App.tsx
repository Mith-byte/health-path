import { useCallback, useEffect, useReducer, useState } from 'react'
import PathSelector from './components/PathSelector'
import PixelRunner from './components/PixelRunner'
import DiseaseEncounter from './components/DiseaseEncounter'
import SoundHeader from './components/SoundHeader'
import EntryLoader from './components/EntryLoader'
import { DISEASE_PATHS } from './data/paths'
import { gameReducer, INITIAL_GAME_STATE } from './engine/gameReducer'
import type { DiseasePath, Side } from './types/game'

function pathFromLocation(): DiseasePath | null {
  const id = new URL(window.location.href).searchParams.get('path')
  return DISEASE_PATHS.find((path) => path.id === id) ?? null
}

export default function App() {
  const [game, dispatch] = useReducer(gameReducer, undefined, () => {
    const path = pathFromLocation()
    return path ? gameReducer(INITIAL_GAME_STATE, { type: 'START_PATH', path }) : INITIAL_GAME_STATE
  })
  const [selectorKey, setSelectorKey] = useState(0)
  const [feedbackComplete, setFeedbackComplete] = useState(false)
  const [entryReady, setEntryReady] = useState(false)
  const finishEntry = useCallback(() => setEntryReady(true), [])

  useEffect(() => {
    function onHistoryChange() {
      const path = pathFromLocation()
      dispatch(path ? { type: 'START_PATH', path } : { type: 'RESET_PATH' })
      setFeedbackComplete(false)
      setEntryReady(false)
      setSelectorKey((key) => key + 1)
    }
    window.addEventListener('popstate', onHistoryChange)
    return () => window.removeEventListener('popstate', onHistoryChange)
  }, [])

  function selectPath(path: DiseasePath) {
    const url = new URL(window.location.href)
    url.searchParams.set('path', path.id)
    window.history.pushState(null, '', url)
    setFeedbackComplete(false)
    setEntryReady(false)
    dispatch({ type: 'START_PATH', path })
  }

  function returnToDoors() {
    const url = new URL(window.location.href)
    url.searchParams.delete('path')
    window.history.replaceState(null, '', url)
    dispatch({ type: 'RESET_PATH' })
    setFeedbackComplete(false)
    setEntryReady(false)
    setSelectorKey((key) => key + 1)
  }

  const chooseGate = useCallback((gateId: string, side: Side) => {
    dispatch({ type: 'CHOOSE_GATE', gateId, side })
  }, [])
  const completePath = useCallback(() => setFeedbackComplete(true), [])

  function retryPath() {
    if (!game.activePath) return
    setFeedbackComplete(false)
    setEntryReady(true)
    dispatch({ type: 'START_PATH', path: game.activePath })
  }

  const showingRunner = Boolean(game.activePath && entryReady && !(game.status !== 'running' && feedbackComplete))
  const showingSelector = !game.activePath

  return (
    <div className="app-frame">
      {!showingRunner && !showingSelector && <SoundHeader />}
      {!game.activePath ? (
        <PathSelector key={selectorKey} onSelect={selectPath} />
      ) : !entryReady ? (
        <EntryLoader key={game.activePath.id} path={game.activePath} onComplete={finishEntry} />
      ) : game.status !== 'running' && feedbackComplete ? (
        <DiseaseEncounter
          path={game.activePath} resistance={game.resistance} choices={game.choices}
          defeated={game.status === 'defeated'}
          onRetry={retryPath} onReturn={returnToDoors}
        />
      ) : (
        <PixelRunner key={game.activePath.id} state={game} onChoose={chooseGate} onComplete={completePath} onReturn={returnToDoors} />
      )}
      <footer className="disclaimer">
        Bilgilendirme amaçlı simülasyondur; tıbbi tanı veya tedavi yerine geçmez.
      </footer>
    </div>
  )
}
