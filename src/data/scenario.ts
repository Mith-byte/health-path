export interface Scenario {
  prompt: string
  safer: string
  riskier: string
  positiveNote: string
  negativeNote: string
  penalty: number
  reward: number
}

export function scenario(
  prompt: string, safer: string, riskier: string,
  positiveNote: string, negativeNote: string, penalty = -16, reward = 14,
): Scenario {
  return { prompt, safer, riskier, positiveNote, negativeNote, penalty, reward }
}
