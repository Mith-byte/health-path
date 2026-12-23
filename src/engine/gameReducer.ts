import type { DiseasePath, GameState, Side } from '../types/game'

export const INITIAL_GAME_STATE: GameState = {
  activePath: null,
  status: 'running',
  gateIndex: 0,
  resistance: 50,
  choices: [],
}

export type GameAction =
  | { type: 'START_PATH'; path: DiseasePath }
  | { type: 'CHOOSE_GATE'; gateId: string; side: Side }
  | { type: 'RESET_PATH' }

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'START_PATH':
      return { ...INITIAL_GAME_STATE, activePath: action.path }
    case 'RESET_PATH':
      return { ...INITIAL_GAME_STATE }
    case 'CHOOSE_GATE': {
      const gate = state.activePath?.gates[state.gateIndex]
      if (state.status !== 'running' || !gate || gate.id !== action.gateId) return state
      const option = gate[action.side]
      const gateIndex = state.gateIndex + 1
      const resistance = Math.max(0, Math.min(100, state.resistance + option.resistanceChange))
      return {
        ...state,
        gateIndex,
        resistance,
        choices: [...state.choices, {
          gateId: gate.id, side: action.side, label: option.label,
          delta: option.resistanceChange, note: option.feedback,
        }],
        status: resistance <= 0 ? 'defeated' : gateIndex >= state.activePath!.gates.length ? 'encounter_ready' : 'running',
      }
    }
  }
}
