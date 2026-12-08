import { describe, it, expect } from 'vitest'
import { grahamScan, grahamOrder, cross, sortUnique, areaOf, perimeterOf, Pt } from './hull'
const P = (...c: number[][]): Pt[] => c.map(([x, y]) => ({ x, y }))
describe('cross', () => {
  it('sign convention', () => {
    expect(cross({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 })).toBeGreaterThan(0)
    expect(cross({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: -1 })).toBeLessThan(0)
    expect(cross({ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 2 })).toBe(0)
  })
})
describe('pivot and polar sort', () => {
  it('pivot is lowest y, ties lowest x; rest in CCW angular order, nearer first on ties', () => {
    const o = grahamOrder(P([3, 1], [1, 1], [5, 5], [2, 2], [3, 3], [1, 5]))
    expect(o[0]).toEqual({ x: 1, y: 1 })
    expect(o.slice(1)).toEqual(P([3, 1], [2, 2], [3, 3], [5, 5], [1, 5]))
  })
})
describe('grahamScan', () => {
  it('square with interior points', () => {
    const t = grahamScan(P([0, 0], [4, 0], [4, 4], [0, 4], [2, 2], [1, 3], [3, 1], [2, 5]))
    expect(t.hull).toEqual(P([0, 0], [4, 0], [4, 4], [2, 5], [0, 4]))
    expect(t.perimeter).toBeCloseTo(16.472, 3); expect(t.area).toBeCloseTo(18, 6)
  })
  it('removes duplicates', () => {
    const t = grahamScan(P([0, 0], [0, 0], [4, 0], [4, 0], [2, 3], [2, 3]))
    expect(t.total).toBe(6); expect(t.unique).toBe(3); expect(t.hull.length).toBe(3)
  })
  it('drops collinear boundary points (nearer first on the pivot ray and on the last ray)', () => {
    const t = grahamScan(P([0, 0], [2, 0], [4, 0], [4, 4], [0, 2], [0, 4]))
    expect(t.hull).toEqual(P([0, 0], [4, 0], [4, 4], [0, 4]))
  })
  it('all collinear gives 2 hull points and zero area', () => {
    const t = grahamScan(P([0, 0], [1, 1], [2, 2], [3, 3]))
    expect(t.hull).toEqual(P([0, 0], [3, 3])); expect(t.area).toBe(0)
    expect(grahamScan(P([0, 5], [0, 1], [0, 3])).hull).toEqual(P([0, 1], [0, 5]))
  })
  it('handles fewer than 3 points', () => {
    expect(grahamScan(P([1, 1], [2, 2])).hull).toEqual([])
    expect(grahamScan(P([1, 1], [1, 1], [1, 1])).hull.length).toBe(1)
  })
  it('matches a brute-force check on random sets', () => {
    for (let r = 0; r < 200; r++) {
      const pts = Array.from({ length: 5 + (r % 30) }, () => ({ x: Math.floor(Math.random() * 10), y: Math.floor(Math.random() * 10) }))
      const t = grahamScan(pts), u = sortUnique(pts)
      if (t.hull.length < 3) continue
      t.hull.forEach((a, i) => { const b = t.hull[(i + 1) % t.hull.length]; u.forEach(q => expect(cross(a, b, q)).toBeGreaterThanOrEqual(0)) })
      t.hull.forEach((a, i) => expect(cross(a, t.hull[(i + 1) % t.hull.length], t.hull[(i + 2) % t.hull.length])).toBeGreaterThan(0))
    }
  })
  it('every pop corresponds to cross <= 0 and every evaluation predicts the next action', () => {
    const t = grahamScan(P([0, 0], [4, 0], [4, 4], [0, 4], [2, 2], [1, 3], [3, 1], [2, 5]))
    t.steps.forEach((s, k) => {
      if (s.action === 'pop') expect(s.cross!).toBeLessThanOrEqual(0)
      if (s.action === 'eval') expect(t.steps[k + 1].action === 'pop').toBe(s.cross! <= 0)
    })
  })
  it('perimeter/area helpers', () => {
    const sq = P([0, 0], [2, 0], [2, 2], [0, 2])
    expect(perimeterOf(sq).value).toBe(8); expect(areaOf(sq).value).toBe(4)
  })
})
