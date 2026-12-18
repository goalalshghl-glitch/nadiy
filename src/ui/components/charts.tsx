// رسوم بيانية خفيفة بدون مكتبات: خط مع مؤشر وتلميح، وأعمدة. الأرقام دائمًا بلون النص.
import { useEffect, useRef, useState } from 'react'

export interface Series { name: string; points: { date: string; v: number }[]; color: string; dashed?: boolean }

const fmtD = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'short' })

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [w, setW] = useState(320)
  useEffect(() => {
    if (!ref.current) return
    const ro = new ResizeObserver((e) => setW(Math.max(200, e[0].contentRect.width)))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  return [ref, w] as const
}

export function LineChart(props: { series: Series[]; height?: number; unit?: string; target?: number | null; label: string }) {
  const [ref, W] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const H = props.height ?? 180
  const pad = { t: 12, r: 8, b: 24, l: 36 }
  const all = props.series.flatMap((s) => s.points)
  if (all.length === 0) return <div ref={ref} className="chart-empty">لا توجد بيانات بعد</div>
  const dates = [...new Set(all.map((p) => p.date))].sort()
  const t = (d: string) => new Date(d + 'T12:00:00').getTime()
  const x0 = t(dates[0]), x1 = Math.max(t(dates.at(-1)!), x0 + 86400000)
  const vals = all.map((p) => p.v).concat(props.target != null ? [props.target] : [])
  let lo = Math.min(...vals), hi = Math.max(...vals)
  const span = Math.max(hi - lo, Math.abs(hi) * 0.02, 1)
  lo -= span * 0.15; hi += span * 0.15
  // الزمن من اليمين إلى اليسار (RTL): الأقدم يمينًا
  const X = (d: string) => W - pad.r - ((t(d) - x0) / (x1 - x0)) * (W - pad.l - pad.r)
  const Y = (v: number) => pad.t + (1 - (v - lo) / (hi - lo)) * (H - pad.t - pad.b)
  const ticks = [lo + (hi - lo) * 0.15, (lo + hi) / 2, hi - (hi - lo) * 0.15]
  const main = props.series[0]
  const hp = hover != null ? main.points[hover] : null
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const mx = e.clientX - r.left
    let best = 0, bd = Infinity
    main.points.forEach((p, i) => { const d = Math.abs(X(p.date) - mx); if (d < bd) { bd = d; best = i } })
    setHover(best)
  }
  return (
    <div ref={ref} className="chart">
      <svg width={W} height={H} role="img" aria-label={props.label} onPointerMove={onMove} onPointerLeave={() => setHover(null)} style={{ touchAction: 'pan-y' }}>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={W - pad.r} y1={Y(v)} y2={Y(v)} className="grid" />
            <text x={4} y={Y(v) + 4} className="axis">{Math.round(v * 10) / 10}</text>
          </g>
        ))}
        {props.target != null && <>
          <line x1={pad.l} x2={W - pad.r} y1={Y(props.target)} y2={Y(props.target)} className="target" />
          <text x={W - pad.r} y={Y(props.target) - 4} className="axis" textAnchor="end">المستهدف</text>
        </>}
        {props.series.map((s) => (
          <g key={s.name}>
            <polyline fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={s.dashed ? '4 4' : undefined}
              points={s.points.map((p) => `${X(p.date)},${Y(p.v)}`).join(' ')} />
            {!s.dashed && s.points.length <= 40 && s.points.map((p) => <circle key={p.date} cx={X(p.date)} cy={Y(p.v)} r={3.5} fill={s.color} stroke="var(--surface)" strokeWidth={2} />)}
          </g>
        ))}
        <text x={W - pad.r} y={H - 6} className="axis" textAnchor="end">{fmtD(dates[0])}</text>
        <text x={pad.l} y={H - 6} className="axis">{fmtD(dates.at(-1)!)}</text>
        {hp && <>
          <line x1={X(hp.date)} x2={X(hp.date)} y1={pad.t} y2={H - pad.b} className="cross" />
          <circle cx={X(hp.date)} cy={Y(hp.v)} r={5} fill={main.color} stroke="var(--surface)" strokeWidth={2} />
        </>}
      </svg>
      {hp && (
        <div className="tooltip" style={{ insetInlineStart: Math.min(Math.max(W - X(hp.date) - 60, 0), W - 130) }}>
          <b>{fmtD(hp.date)}</b>
          {props.series.map((s) => { const p = s.points.find((q) => q.date === hp.date); return p ? <div key={s.name}><i style={{ background: s.color }} />{s.name}: <span className="num">{p.v}</span> {props.unit}</div> : null })}
        </div>
      )}
      {props.series.length > 1 && (
        <div className="legend">{props.series.map((s) => <span key={s.name}><i style={{ background: s.color, opacity: s.dashed ? 0.6 : 1 }} />{s.name}</span>)}</div>
      )}
    </div>
  )
}

/** أعمدة رأسية مع خط هدف اختياري؛ التلميح عند اللمس */
export function Bars(props: { items: { label: string; v: number; title?: string }[]; target?: number | null; color?: string; unit?: string; height?: number; label: string }) {
  const [hover, setHover] = useState<number | null>(null)
  const H = props.height ?? 120
  const max = Math.max(1, props.target ?? 0, ...props.items.map((i) => i.v)) * 1.1
  if (!props.items.length) return <div className="chart-empty">لا توجد بيانات بعد</div>
  return (
    <div className="bars" role="group" aria-label={props.label}>
      <div className="bars-plot" style={{ height: H }}>
        {props.target != null && <div className="bars-target" style={{ bottom: `${(props.target / max) * 100}%` }}><span>الهدف <span className="num">{props.target}</span></span></div>}
        {props.items.map((it, i) => (
          <button key={i} type="button" className="bar-col" onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} aria-label={`${it.title ?? it.label}: ${it.v} ${props.unit ?? ''}`}>
            {hover === i && <span className="bar-tip num">{it.v}</span>}
            <i style={{ height: `${Math.max(it.v ? 3 : 0, (it.v / max) * 100)}%`, background: props.color ?? 'var(--accent)', opacity: hover == null || hover === i ? 1 : 0.55 }} />
          </button>
        ))}
      </div>
      <div className="bars-labels">{props.items.map((it, i) => <span key={i}>{it.label}</span>)}</div>
    </div>
  )
}

/** أعمدة أفقية مرتبة (للعضلات) */
export function HBars(props: { items: { label: string; v: number }[]; unit?: string; color?: string }) {
  const max = Math.max(1, ...props.items.map((i) => i.v))
  if (!props.items.length) return <div className="chart-empty">لا توجد بيانات بعد</div>
  return (
    <div className="stack" style={{ gap: 8 }}>
      {props.items.map((it) => (
        <div key={it.label} className="row" style={{ gap: 10 }}>
          <span className="small" style={{ width: 92, flex: 'none' }}>{it.label}</span>
          <div className="bar"><i style={{ width: `${(it.v / max) * 100}%`, background: props.color }} /></div>
          <span className="num small" style={{ width: 34, textAlign: 'left' }}>{Math.round(it.v * 10) / 10}</span>
        </div>
      ))}
    </div>
  )
}
