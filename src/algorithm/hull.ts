// Pure algorithm module (no React). Graham scan with a full step trace.
export type Pt = { x: number; y: number }
export type Phase = 'pivot' | 'sort' | 'scan' | 'done'
export type Action = 'init' | 'pivot' | 'sorted' | 'eval' | 'pop' | 'keep' | 'push' | 'finish' | 'degenerate'

/** cross(o,a,b) = (a-o) x (b-o). >0 CCW (left turn), <0 CW, 0 collinear. */
export const cross = (o: Pt, a: Pt, b: Pt) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x)
const d2 = (a: Pt, b: Pt) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2

/** One genuine algorithm state. Indices refer to Trace.sorted (index 0 = pivot). */
export interface Step {
  phase: Phase
  line: number               // pseudocode line being executed (see PSEUDOCODE)
  action: Action
  i: number | null           // index of p[i] currently processed
  iter: number               // scan iteration counter
  hull: number[]             // snapshot of the stack H
  removed: number[]          // points popped so far
  tri: [number, number, number] | null // (O, A, B) used for the cross product
  cross: number | null
  msg: string
}
export interface Trace {
  total: number; unique: number
  sorted: Pt[]; steps: Step[]   // sorted = [pivot, ...points ordered by polar angle]
  hullIdx: number[]; hull: Pt[]
  perimeter: number; area: number
  perimeterTerms: number[]; areaTerms: number[]
}

export const PSEUDOCODE = [
  'remove duplicate points; need at least 3',             // 0
  'pivot = lowest y (ties: lowest x); make it p[0]',      // 1
  'sort p[1..n-1] by polar angle around pivot',           // 2
  '     (equal angle: nearer point first)',               // 3 (continuation of line 2)
  'H = [p[0]]',                                           // 4
  'for i = 1 to n-1',                                     // 5
  '  while |H| >= 2 and cross(H[-2], H[-1], p[i]) <= 0:', // 6
  '      pop H',                                          // 7
  '  push p[i]',                                          // 8
  'hull = H            // counter-clockwise from pivot',  // 9
  'perimeter = Σ dist(H[k], H[k+1]);  area = |Σ(x[k]*y[k+1] - x[k+1]*y[k])| / 2', // 10
]

export const sortUnique = (pts: Pt[]): Pt[] => {
  const s = [...pts].sort((a, b) => a.x - b.x || a.y - b.y)
  return s.filter((p, i) => i === 0 || p.x !== s[i - 1].x || p.y !== s[i - 1].y)
}
/** Pivot first, then the rest sorted by polar angle (cross-product comparator, nearer first on ties). */
export function grahamOrder(unique: Pt[]): Pt[] {
  if (unique.length === 0) return []
  let pi = 0
  unique.forEach((q, k) => { if (q.y < unique[pi].y || (q.y === unique[pi].y && q.x < unique[pi].x)) pi = k })
  const pv = unique[pi]
  const rest = unique.filter((_, k) => k !== pi).sort((a, b) => {
    const c = cross(pv, a, b)
    return c > 0 ? -1 : c < 0 ? 1 : d2(pv, a) - d2(pv, b)
  })
  return [pv, ...rest]
}
export const angleDeg = (pv: Pt, q: Pt) => (Math.atan2(q.y - pv.y, q.x - pv.x) * 180) / Math.PI

export function perimeterOf(h: Pt[]) {
  const terms = h.map((a, i) => { const b = h[(i + 1) % h.length]; return Math.hypot(a.x - b.x, a.y - b.y) })
  return { value: terms.reduce((s, t) => s + t, 0), terms }
}
export function areaOf(h: Pt[]) {
  const terms = h.map((a, i) => { const b = h[(i + 1) % h.length]; return a.x * b.y - b.x * a.y })
  return { value: Math.abs(terms.reduce((s, t) => s + t, 0)) / 2, terms }
}

export function grahamScan(points: Pt[]): Trace {
  const p = grahamOrder(sortUnique(points))
  const n = p.length
  const steps: Step[] = []
  const H: number[] = []
  let removed: number[] = []
  const base = { total: points.length, unique: n, sorted: p }
  const emit = (s: Partial<Step> & Pick<Step, 'phase' | 'line' | 'action' | 'msg'>) =>
    steps.push({ i: null, iter: 0, tri: null, cross: null, ...s, hull: [...H], removed: [...removed] })
  const finish = (hullIdx: number[]): Trace => {
    const hull = hullIdx.map(k => p[k])
    const per = perimeterOf(hull), ar = areaOf(hull)
    return { ...base, steps, hullIdx, hull, perimeter: hull.length > 1 ? per.value : 0, area: ar.value, perimeterTerms: per.terms, areaTerms: ar.terms }
  }

  if (points.length < 3) {
    emit({ phase: 'done', line: 0, action: 'degenerate', msg: `Only ${points.length} point(s) entered – at least 3 are needed.` })
    return finish([])
  }
  emit({ phase: 'pivot', line: 0, action: 'init', msg: `Input: ${points.length} points → ${n} unique (${points.length - n} duplicate(s) removed).` })
  if (n < 3) {
    emit({ phase: 'done', line: 0, action: 'degenerate', msg: `Only ${n} distinct point(s) after removing duplicates – the hull is degenerate.` })
    return finish(p.map((_, k) => k))
  }
  emit({ phase: 'pivot', line: 1, action: 'pivot', i: 0, msg: `Pivot p[0] = (${p[0].x}, ${p[0].y}): lowest y (ties → lowest x). It is always on the hull.` })
  emit({ phase: 'sort', line: 2, action: 'sorted', msg: `Sorted p[1..${n - 1}] by polar angle θ = atan2(y−y₀, x−x₀) around the pivot; equal angles → nearer first.` })
  H.push(0)
  emit({ phase: 'scan', line: 4, action: 'init', msg: 'H = [p[0]]. The stack starts with the pivot.' })

  for (let i = 1; i < n; i++) {
    emit({ phase: 'scan', line: 5, action: 'init', i, iter: i, msg: `Process p[${i}] = (${p[i].x}, ${p[i].y}).` })
    for (;;) {
      if (H.length < 2) {
        emit({ phase: 'scan', line: 6, action: 'keep', i, iter: i, msg: `|H| = ${H.length} < 2: not enough points for a turn test.` })
        break
      }
      const tri: [number, number, number] = [H[H.length - 2], H[H.length - 1], i]
      const c = cross(p[tri[0]], p[tri[1]], p[tri[2]])
      emit({ phase: 'scan', line: 6, action: 'eval', i, iter: i, tri, cross: c, msg: `cross(H[-2], H[-1], p[${i}]) = ${c}` })
      if (c <= 0) {
        const v = H.pop()!; removed = [...removed, v]
        emit({ phase: 'scan', line: 7, action: 'pop', i, iter: i, tri, cross: c, msg: `${c < 0 ? 'Clockwise turn' : 'Collinear'} → pop p[${v}].` })
      } else break
    }
    H.push(i)
    emit({ phase: 'scan', line: 8, action: 'push', i, iter: i, msg: `Push p[${i}]. |H| = ${H.length}.` })
  }
  emit({ phase: 'scan', line: 9, action: 'finish', msg: `Scan complete: the stack H holds the ${H.length} hull vertices.` })
  const tr = finish([...H])
  emit({ phase: 'done', line: 10, action: 'finish', msg: `Perimeter = ${tr.perimeter.toFixed(3)}, Area = ${tr.area.toFixed(3)}.` })
  return { ...tr, steps }
}
