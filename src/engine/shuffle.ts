/** Girdi dizisini değiştirmeden Fisher–Yates karıştırması yapar. */
export function shuffle<T>(items: readonly T[]): T[] {
  const shuffled = [...items]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const previous = shuffled[i]
    shuffled[i] = shuffled[j]
    shuffled[j] = previous
  }
  return shuffled
}
