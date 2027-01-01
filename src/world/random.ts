/** Random numbers that are the same on every visit, so scenery never moves. */
export function seededRandom(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}
