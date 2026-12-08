import { ReactNode } from 'react'
import { PSEUDOCODE, Step, Trace, Pt, perimeterOf, areaOf, angleDeg } from '../algorithm/hull'

export const Card = ({ title, children, className = '' }: { title: string; children: ReactNode; className?: string }) => (
  <section className={`rounded-xl border border-slate-700 bg-slate-900/80 p-4 ${className}`}>
    <h2 className="text-xs font-semibold uppercase tracking-wider text-sky-400 mb-2">{title}</h2>{children}
  </section>)
export const fmt = (n: number) => String(Number(n.toFixed(3)))
const pt = (p: Pt) => `(${fmt(p.x)}, ${fmt(p.y)})`

export function Stats({ trace, step, idx }: { trace: Trace; step: Step; idx: number }) {
  const done = step.phase === 'done'
  const boundary = done ? trace.hull.length : null
  const rows: [string, string][] = [
    ['Total points', String(trace.total)], ['Unique points', String(trace.unique)],
    ['Boundary points', boundary === null ? `${step.hull.length} (so far)` : String(boundary)],
    ['Interior points', boundary === null ? '—' : String(trace.unique - boundary)],
    ['Phase', step.phase.toUpperCase()], ['Iteration', step.i === null ? '—' : `${step.iter} (p[${step.i}])`],
    ['Step', `${idx + 1} / ${trace.steps.length}`], ['Cross value', step.cross === null ? '—' : fmt(step.cross)],
    ['Perimeter', done ? fmt(trace.perimeter) : '—'], ['Area', done ? fmt(trace.area) : '—'],
  ]
  return <Card title="Live statistics">
    <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">{rows.map(([k, v]) => <div key={k} className="flex justify-between border-b border-slate-800 py-0.5"><dt className="text-slate-400">{k}</dt><dd className="font-mono text-slate-100">{v}</dd></div>)}</dl>
    <p className="mt-2 text-xs text-slate-400">Time: <b className="text-slate-200">O(n log n)</b> (sort dominates, scans are O(n) amortised) · Space: <b className="text-slate-200">O(n)</b></p>
  </Card>
}

export function Pseudocode({ line }: { line: number }) {
  return <Card title="Pseudocode (Graham scan)"><pre className="text-[11.5px] leading-5 font-mono overflow-x-auto">
    {PSEUDOCODE.map((l, i) => <div key={i} className={`px-2 rounded ${i === line ? 'bg-amber-400/20 text-amber-200 border-l-2 border-amber-400' : 'text-slate-400 border-l-2 border-transparent'}`}>{l}</div>)}</pre></Card>
}

export function MathPanel({ trace, step }: { trace: Trace; step: Step }) {
  const S = trace.sorted, tri = step.tri
  let calc: ReactNode = <p className="text-sm text-slate-300">{step.msg}</p>
  if (tri && step.cross !== null) {
    const [O, A, B] = tri.map(k => S[k]); const c = step.cross
    const a = A.x - O.x, b = B.y - O.y, d = A.y - O.y, e = B.x - O.x
    const kind = c > 0 ? 'Positive → counter-clockwise (left turn)' : c < 0 ? 'Negative → clockwise (right turn)' : 'Zero → collinear'
    calc = <div className="space-y-1 text-sm">
      <p className="font-mono text-slate-300">O = {pt(O)}, A = {pt(A)}, B = {pt(B)}</p>
      <p className="font-mono text-sky-200">= ({fmt(A.x)}−{fmt(O.x)})({fmt(B.y)}−{fmt(O.y)}) − ({fmt(A.y)}−{fmt(O.y)})({fmt(B.x)}−{fmt(O.x)})</p>
      <p className="font-mono text-sky-200">= ({fmt(a)})({fmt(b)}) − ({fmt(d)})({fmt(e)}) = <b className="text-white">{fmt(c)}</b></p>
      <p className={c > 0 ? 'text-green-400' : 'text-red-400'}>{kind}</p>
      <p className="text-slate-200">{step.action === 'pop' || c <= 0 ? `cross ≤ 0 ⇒ A is not a strict left turn, so A = p[${tri[1]}] is removed from the stack.` : `cross > 0 ⇒ A stays; B = p[${tri[2]}] is pushed next.`}</p></div>
  }
  if (!tri && (step.phase === 'sort' || (step.phase === 'pivot' && step.line >= 1)) && S.length > 2) {
    const pv = S[0]
    calc = <div className="text-sm space-y-1">
      <p className="text-slate-300">{step.msg}</p>
      {step.phase === 'sort' && <>
        <p className="font-mono text-sky-200 text-xs">θ = atan2(y − y₀, x − x₀), pivot (x₀, y₀) = {pt(pv)}</p>
        <div className="max-h-36 overflow-y-auto rounded bg-slate-800/70 p-2 font-mono text-xs text-slate-200">
          {S.slice(1).map((q, k) => <div key={k}>p[{k + 1}] {pt(q)} → θ = {angleDeg(pv, q).toFixed(1)}°, d = {fmt(Math.hypot(q.x - pv.x, q.y - pv.y))}</div>)}</div></>}
    </div>
  }
  const done = step.phase === 'done' && trace.hull.length > 1
  const per = perimeterOf(trace.hull), ar = areaOf(trace.hull)
  return <Card title="Mathematics">
    <p className="font-mono text-xs text-amber-200 mb-1">Cross(O,A,B) = (Ax−Ox)(By−Oy) − (Ay−Oy)(Bx−Ox)</p>
    <p className="text-xs text-slate-400 mb-2">&gt; 0 counter-clockwise · &lt; 0 clockwise · = 0 collinear (popped when ≤ 0)</p>{calc}
    <div className="mt-3 pt-2 border-t border-slate-800 text-xs space-y-1">
      <p className="font-mono text-slate-300">Perimeter = Σ √((xᵢ₊₁−xᵢ)² + (yᵢ₊₁−yᵢ)²)</p>
      {done ? <p className="font-mono text-emerald-300 break-words">= {per.terms.map(fmt).join(' + ')} = {fmt(per.value)}</p> : <p className="text-slate-500">computed on the final step</p>}
      <p className="font-mono text-slate-300">Area = ½ |Σ (xᵢ·yᵢ₊₁ − xᵢ₊₁·yᵢ)| (Shoelace)</p>
      {done ? <p className="font-mono text-emerald-300 break-words">= ½ |{ar.terms.map(fmt).join(' + ')}| = {fmt(ar.value)}</p> : <p className="text-slate-500">computed on the final step</p>}
    </div></Card>
}
