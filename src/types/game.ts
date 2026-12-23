export type PathCategory = 'enfeksiyon' | 'kardiyometabolik' | 'solunum' | 'fiziksel-sakatlik' | 'kriz-ilk-yardim'
export type Side = 'left' | 'right'

export interface GateOption {
  label: string
  resistanceChange: number
  feedback: string
}

export interface GatePair {
  id: string
  prompt: string
  left: GateOption
  right: GateOption
}

export interface DiseasePath {
  id: string
  title: string
  subtitle: string
  category: PathCategory
  theme: { background: string; surface: string; accent: string }
  accentHex: string
  surfaceHex: string
  earlyWarning: string
  passThreshold: number
  gates: GatePair[]
  status: 'hazir' | 'taslak'
}

export interface ChoiceRecord {
  gateId: string
  side: Side
  label: string
  delta: number
  note: string
}

export interface GameState {
  activePath: DiseasePath | null
  status: 'running' | 'encounter_ready' | 'defeated'
  gateIndex: number
  resistance: number
  choices: ChoiceRecord[]
}

export interface OutcomeSummary {
  pathId: string
  resistance: number
  stabilized: boolean
  lowestChoices: ChoiceRecord[]
  shareText: string
}
