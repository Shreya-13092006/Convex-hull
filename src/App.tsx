import { useEffect, useMemo, useRef, useState } from 'react'
import { grahamScan } from './algorithm/hull'
import { PRESETS, randomPoints } from './algorithm/presets'
import Plane, { Legend, UPt } from './components/Plane'
import { Card, MathPanel, Pseudocode, Stats } from './components/Panels'

const btn = 'px-3 py-1.5 rounded-lg text-sm font-medium bg-slate-800 hover:bg-slate-700 border border-slate-600 disabled:opacity-40 disabled:hover:bg-slate-800 transition'
const accent = 'px-4 py-1.5 rounded-lg text-sm font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 transition'

export default function App() {
  const nextId = useRef(1)
  const mk = (ps: { x: number; y: number }[]): UPt[] => ps.map(p => ({ ...p, id: nextId.current++ }))
  const [points, setPoints] = useState<UPt[]>(() => mk(PRESETS[5].make()))
  const [idx, setIdx] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(5)
  const [cx, setCx] = useState(''); const [cy, setCy] = useState(''); const [count, setCount] = useState(20)
  const trace = useMemo(() => grahamScan(points), [points])
  const last = trace.steps.length - 1
  const step = trace.steps[Math.min(idx, last)]

  useEffect(() => { setIdx(0); setPlaying(false) }, [points])          // any edit restarts the simulation
  useEffect(() => {
    if (!playing) return
    if (idx >= last) { setPlaying(false); return }
    const t = setTimeout(() => setIdx(i => Math.min(i + 1, last)), 1300 - speed * 120)
    return () => clearTimeout(t)
  }, [playing, idx, last, speed])
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return
      if (e.key === 'ArrowRight') setIdx(i => Math.min(i + 1, last)); if (e.key === 'ArrowLeft') setIdx(i => Math.max(i - 1, 0)); if (e.key === ' ') { e.preventDefault(); setPlaying(p => !p) }
    }
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h)
  }, [last])

  const addManual = () => {
    const x = parseFloat(cx), y = parseFloat(cy)
    if (Number.isFinite(x) && Number.isFinite(y)) { setPoints(p => [...p, ...mk([{ x, y }])]); setCx(''); setCy('') }
  }
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 lg:p-6">
      <header className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div><h1 className="text-2xl font-bold">Convex Hull Visualizer</h1>
          <p className="text-sm text-slate-400">Graham Scan · Geographic Boundary Identification (AAM Batch 6)</p></div>
        <p className="text-xs text-slate-500">Click canvas to add · drag to move · double-click / right-click to delete · ← → step · Space play</p>
      </header>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="space-y-3">
          <Plane points={points} trace={trace} step={step}
            onAdd={p => setPoints(ps => [...ps, ...mk([p])])}
            onMove={(id, p) => setPoints(ps => ps.map(q => q.id === id ? { ...q, ...p } : q))}
            onDelete={id => setPoints(ps => ps.filter(q => q.id !== id))} />
          <Legend />
          <div className="rounded-xl border border-slate-700 bg-slate-900/80 p-3 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <button className={accent} onClick={() => { if (idx >= last) setIdx(0); setPlaying(p => !p) }}>{playing ? '⏸ Pause' : '▶ Play'}</button>
              <button className={btn} disabled={idx <= 0} onClick={() => { setPlaying(false); setIdx(i => i - 1) }}>⏮ Prev</button>
              <button className={btn} disabled={idx >= last} onClick={() => { setPlaying(false); setIdx(i => i + 1) }}>Next ⏭</button>
              <button className={btn} onClick={() => { setPlaying(false); setIdx(0) }}>↺ Restart</button>
              <label className="flex items-center gap-2 text-sm text-slate-300 ml-auto">Speed
                <input type="range" min={1} max={10} value={speed} onChange={e => setSpeed(+e.target.value)} className="accent-sky-400" /></label>
            </div>
            <input type="range" min={0} max={last} value={Math.min(idx, last)} onChange={e => { setPlaying(false); setIdx(+e.target.value) }} className="w-full accent-sky-400" aria-label="Step" />
            <p className="text-sm rounded-lg bg-slate-800 px-3 py-2 text-amber-200 min-h-[2.5rem]">{step.msg}</p>
          </div>
          <Card title="Points & test cases">
            <div className="flex flex-wrap gap-2 mb-3">{PRESETS.map(p => <button key={p.name} className={btn} onClick={() => setPoints(mk(p.make()))}>{p.name}</button>)}</div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <input className="w-20 rounded bg-slate-800 border border-slate-600 px-2 py-1" placeholder="x" value={cx} onChange={e => setCx(e.target.value)} onKeyDown={e => e.key === 'Enter' && addManual()} />
              <input className="w-20 rounded bg-slate-800 border border-slate-600 px-2 py-1" placeholder="y" value={cy} onChange={e => setCy(e.target.value)} onKeyDown={e => e.key === 'Enter' && addManual()} />
              <button className={btn} onClick={addManual}>Add point</button>
              <span className="text-slate-600">|</span>
              <input type="number" min={1} max={200} className="w-16 rounded bg-slate-800 border border-slate-600 px-2 py-1" value={count} onChange={e => setCount(+e.target.value)} />
              <button className={btn} onClick={() => setPoints(mk(randomPoints(Math.max(1, Math.min(200, count || 1)))))}>Generate random</button>
              <button className={btn} onClick={() => setPoints([])}>Reset (clear)</button>
            </div>
          </Card>
        </div>
        <div className="space-y-4"><MathPanel trace={trace} step={step} /><Stats trace={trace} step={step} idx={Math.min(idx, last)} /><Pseudocode line={step.line} /></div>
      </div>
    </div>
  )
}
