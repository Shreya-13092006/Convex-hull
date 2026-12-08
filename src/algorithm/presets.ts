import type { Pt } from './hull'
const r1 = (n: number) => Math.round(n * 10) / 10
export const randomPoints = (n: number, w = 20, h = 13): Pt[] =>
  Array.from({ length: n }, () => ({ x: r1(0.5 + Math.random() * w), y: r1(0.5 + Math.random() * h) }))
const P = (...c: number[][]): Pt[] => c.map(([x, y]) => ({ x, y }))
export const PRESETS: { name: string; make: () => Pt[] }[] = [
  { name: 'Square + interior', make: () => P([4, 3], [14, 3], [14, 11], [4, 11], [9, 7], [6, 9], [12, 5], [8, 5], [11, 9]) },
  { name: 'Random scattered', make: () => randomPoints(25) },
  { name: 'Triangle', make: () => P([3, 2], [17, 3], [10, 12], [9, 5], [11, 6], [8, 4]) },
  { name: 'Collinear', make: () => P([2, 3], [5, 5], [8, 7], [11, 9], [14, 11]) },
  { name: 'Duplicates', make: () => P([3, 3], [3, 3], [15, 3], [15, 3], [9, 11], [9, 11], [9, 6], [9, 6], [3, 3]) },
  { name: 'Irregular (sample)', make: () => P([2, 2], [10, 2], [10, 10], [2, 10], [6, 6], [4, 8], [8, 4], [6, 12]) },
  { name: 'Irregular cluster', make: () => [...randomPoints(8, 5, 5).map(p => ({ x: p.x + 2, y: p.y + 2 })), ...P([18, 3], [16, 12], [3, 12], [19, 8])] },
]
