import { useRef, useState } from 'react'
import type { Pt, Step, Trace } from '../algorithm/hull'

export type UPt = Pt & { id: number }
const W = 800, H = 560, PAD = 40, S = 34, XMAX = 21.5, YMAX = 15
export const COLORS = { unprocessed: '#94a3b8', current: '#fbbf24', removed: '#f87171', pivot: '#f472b6', stack: '#22d3ee', final: '#34d399' }
const sx = (x: number) => PAD + x * S, sy = (y: number) => H - PAD - y * S

type Cat = keyof typeof COLORS
export function categorize(trace: Trace, step: Step): Cat[] {
  const inH = new Set(step.hull)
  return trace.sorted.map((_, k) => {
    if (step.phase === 'done' && trace.hullIdx.includes(k)) return 'final'
    if (step.i === k && k !== 0) return 'current'
    if (k === 0 && step.line >= 1) return 'pivot'
    if (inH.has(k)) return 'stack'
    if (step.removed.includes(k)) return 'removed'
    return 'unprocessed'
  })
}

interface Props { points: UPt[]; trace: Trace; step: Step; onAdd: (p: Pt) => void; onMove: (id: number, p: Pt) => void; onDelete: (id: number) => void }
export default function Plane({ points, trace, step, onAdd, onMove, onDelete }: Props) {
  const svg = useRef<SVGSVGElement>(null)
  const [drag, setDrag] = useState<number | null>(null)
  const [sel, setSel] = useState<number | null>(null)
  const cats = categorize(trace, step)
  const key = (p: Pt) => `${p.x},${p.y}`
  const idxOf = new Map(trace.sorted.map((p, k) => [key(p), k]))
  const toWorld = (e: React.PointerEvent): Pt => {
    const r = svg.current!.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * W, py = ((e.clientY - r.top) / r.height) * H
    const c = (v: number, m: number) => Math.min(m, Math.max(0, Math.round(v * 10) / 10))
    return { x: c((px - PAD) / S, XMAX), y: c((H - PAD - py) / S, YMAX) }
  }
  const P = (k: number) => trace.sorted[k]
  const segs: { a: number; b: number; c: string }[] = []
  step.hull.forEach((v, pos) => { if (pos > 0) segs.push({ a: step.hull[pos - 1], b: v, c: step.phase === 'done' ? COLORS.final : COLORS.stack }) })
  const done = step.phase === 'done' && trace.hull.length >= 3
  const tri = step.tri, ok = step.cross !== null && step.cross > 0
  const triColor = step.action === 'eval' ? (ok ? '#4ade80' : '#f87171') : '#f87171'
  return (
    <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className="w-full rounded-xl bg-slate-900 border border-slate-700 touch-none select-none"
      onPointerDown={e => { if ((e.target as Element).getAttribute('data-bg')) { onAdd(toWorld(e)); setSel(null) } }}
      onPointerMove={e => { if (drag !== null) onMove(drag, toWorld(e)) }}
      onPointerUp={() => setDrag(null)} onPointerLeave={() => setDrag(null)}>
      <rect data-bg="1" width={W} height={H} fill="transparent" />
      {Array.from({ length: Math.floor(XMAX) + 1 }, (_, i) => <g key={'x' + i}><line x1={sx(i)} x2={sx(i)} y1={PAD} y2={H - PAD} stroke="#1e293b" /><text x={sx(i)} y={H - PAD + 16} fontSize="10" fill="#64748b" textAnchor="middle">{i}</text></g>)}
      {Array.from({ length: YMAX + 1 }, (_, i) => <g key={'y' + i}><line y1={sy(i)} y2={sy(i)} x1={PAD} x2={W - PAD + 8} stroke="#1e293b" /><text x={PAD - 8} y={sy(i) + 3} fontSize="10" fill="#64748b" textAnchor="end">{i}</text></g>)}
      <line x1={PAD} x2={W - PAD + 8} y1={sy(0)} y2={sy(0)} stroke="#475569" /><line x1={sx(0)} x2={sx(0)} y1={PAD - 10} y2={H - PAD} stroke="#475569" />
      {done && <polygon points={trace.hull.map(p => `${sx(p.x)},${sy(p.y)}`).join(' ')} fill="#34d39922" stroke={COLORS.final} strokeWidth={3} strokeLinejoin="round" />}
      {done && trace.hull.length === 2 && null}
      {!done && segs.map((s, i) => <line key={i} x1={sx(P(s.a).x)} y1={sy(P(s.a).y)} x2={sx(P(s.b).x)} y2={sy(P(s.b).y)} stroke={s.c} strokeWidth={3} strokeLinecap="round" />)}
      {step.phase === 'done' && trace.hull.length === 2 && <line x1={sx(trace.hull[0].x)} y1={sy(trace.hull[0].y)} x2={sx(trace.hull[1].x)} y2={sy(trace.hull[1].y)} stroke={COLORS.final} strokeWidth={3} />}
      {step.phase === 'sort' && trace.sorted.slice(1).map((q, k) => <line key={'r' + k} x1={sx(trace.sorted[0].x)} y1={sy(trace.sorted[0].y)} x2={sx(q.x)} y2={sy(q.y)} stroke="#f472b6" strokeOpacity={0.45} strokeDasharray="3 4" />)}
      {tri && <g stroke={triColor} strokeWidth={2.5} strokeDasharray="6 4" fill="none">
        <line x1={sx(P(tri[0]).x)} y1={sy(P(tri[0]).y)} x2={sx(P(tri[1]).x)} y2={sy(P(tri[1]).y)} />
        <line x1={sx(P(tri[1]).x)} y1={sy(P(tri[1]).y)} x2={sx(P(tri[2]).x)} y2={sy(P(tri[2]).y)} />
        {(['O', 'A', 'B'] as const).map((l, j) => <text key={l} x={sx(P(tri[j]).x) + 10} y={sy(P(tri[j]).y) - 10} fill={triColor} stroke="none" fontSize="13" fontWeight="700">{l}</text>)}
      </g>}
      {points.map(p => {
        const k = idxOf.get(key(p)); const cat = k === undefined ? 'unprocessed' : cats[k]
        return <circle key={p.id} cx={sx(p.x)} cy={sy(p.y)} r={cat === 'current' ? 9 : 7} fill={COLORS[cat]} stroke={sel === p.id ? '#fff' : '#0f172a'} strokeWidth={sel === p.id ? 3 : 2}
          className="cursor-grab transition-colors" onPointerDown={e => { e.stopPropagation(); setDrag(p.id); setSel(p.id); (e.target as Element).setPointerCapture?.(e.pointerId) }}
          onDoubleClick={() => onDelete(p.id)} onContextMenu={e => { e.preventDefault(); onDelete(p.id) }}><title>({p.x}, {p.y}) – double-click or right-click to delete</title></circle>
      })}
      {step.line >= 2 && trace.sorted.map((q, k) => <text key={'l' + k} x={sx(q.x) + 9} y={sy(q.y) + 16} fontSize="10" fill="#cbd5e1" pointerEvents="none">p{k}</text>)}
      {sel !== null && points.find(p => p.id === sel) && <text x={W - 10} y={20} textAnchor="end" fontSize="12" fill="#e2e8f0">Selected: ({points.find(p => p.id === sel)!.x}, {points.find(p => p.id === sel)!.y})  — Delete key / double-click removes</text>}
    </svg>
  )
}
export const Legend = () => (
  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300">
    {([['unprocessed', 'Unprocessed'], ['pivot', 'Pivot p[0]'], ['current', 'Selected / current'], ['stack', 'On stack H'], ['removed', 'Removed (popped)'], ['final', 'Final boundary']] as const).map(([k, l]) =>
      <span key={k} className="flex items-center gap-1.5"><i className="inline-block w-3 h-3 rounded-full" style={{ background: COLORS[k] }} />{l}</span>)}
  </div>
)
