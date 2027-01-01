export type PaintId = 'cherry' | 'teal' | 'sunshine' | 'midnight' | 'plum' | 'gold'

/** Buggy colours at the prize counter. `cost` is in tickets; null is earned by finding every secret. */
export const paints: { id: PaintId; name: string; color: string; cost: number | null }[] = [
  { id: 'cherry', name: 'Cherry', color: '#c8243f', cost: 0 },
  { id: 'teal', name: 'Teal', color: '#128a8c', cost: 3 },
  { id: 'sunshine', name: 'Sunshine', color: '#e88a2d', cost: 3 },
  { id: 'midnight', name: 'Midnight', color: '#2c3f7a', cost: 5 },
  { id: 'plum', name: 'Plum', color: '#7a4a9c', cost: 5 },
  { id: 'gold', name: 'Gold', color: '#e0a21c', cost: null },
]

export const getPaint = (id: PaintId) => paints.find((paint) => paint.id === id)!
