import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import type { Exercise } from '../../workouts/library'
import { MUSCLE_AR, type Muscle } from '../../workouts/muscles'
import { demoFor, type Demo, type Pose, type Pt } from '../../workouts/demos'
import { Sheet } from './ui'

// عرض حركة أصلي من ناديي: شخصية مرسومة عندنا تتحرك داخل التطبيق،
// دون إنترنت ودون أي وسائط خارجية.
const PERIOD = 2400 // دورة كاملة ذهابًا وإيابًا، بلا مقدمات

const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
function poseAt(frames: Pose[], phase: number): Pose {
  const seg = Math.min(frames.length - 2, Math.floor(phase * (frames.length - 1)))
  const local = phase * (frames.length - 1) - seg
  const t = (1 - Math.cos(local * Math.PI)) / 2 // تنعيم البداية والنهاية
  const a = frames[seg]
  const b = frames[seg + 1]
  return Object.fromEntries(Object.keys(a).map((k) => [k, lerp(a[k as keyof Pose], b[k as keyof Pose], t)])) as unknown as Pose
}

// مقطع العضلة المستهدفة على جسم الشخصية (تقريبي، للتظليل فقط).
function muscleSegment(m: Muscle, q: Pose): [Pt, Pt] {
  const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  switch (m) {
    case 'biceps': case 'triceps': return [q.sh, q.el]
    case 'forearms': return [q.el, q.ha]
    case 'front_delts': case 'side_delts': case 'rear_delts': return [q.sh, mid(q.sh, q.el)]
    case 'traps': return [q.neck, q.sh]
    case 'quads': case 'hamstrings': case 'adductors': return [q.hip, q.kn]
    case 'calves': return [q.kn, q.ft]
    case 'glutes': return [q.hip, mid(q.hip, q.kn)]
    case 'abs': case 'obliques': return [mid(q.neck, q.hip), q.hip]
    default: return [q.neck, mid(q.neck, q.hip)] // صدر/ظهر/منشارية
  }
}

function Weight({ at, kind }: { at: Pt; kind: Demo['prop'] }) {
  if (kind === 'barbell') return (
    <g stroke="var(--text-2)" fill="none" strokeWidth={3}>
      <circle cx={at[0]} cy={at[1]} r={9} fill="var(--surface-2)" />
      <circle cx={at[0]} cy={at[1]} r={4} />
    </g>
  )
  if (kind === 'dumbbell') return (
    <g stroke="var(--text-2)" strokeWidth={4} strokeLinecap="round">
      <line x1={at[0] - 8} y1={at[1]} x2={at[0] + 8} y2={at[1]} />
      <line x1={at[0] - 8} y1={at[1] - 6} x2={at[0] - 8} y2={at[1] + 6} />
      <line x1={at[0] + 8} y1={at[1] - 6} x2={at[0] + 8} y2={at[1] + 6} />
    </g>
  )
  if (kind === 'kettlebell') return (
    <g stroke="var(--text-2)" fill="var(--surface-2)" strokeWidth={3}>
      <circle cx={at[0]} cy={at[1] + 8} r={8} />
      <path d={`M ${at[0] - 6} ${at[1] + 4} A 7 7 0 0 1 ${at[0] + 6} ${at[1] + 4}`} fill="none" />
    </g>
  )
  return null
}

export function DemoFigure({ e, phase }: { e: Exercise; phase: number }) {
  const demo = demoFor(e)
  const q = poseAt(demo.frames, phase)
  const line = (pts: Pt[], color: string, w: number, opacity = 1) => (
    <polyline points={pts.map((pt) => pt.join(',')).join(' ')} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={opacity} />
  )
  const [m1, m2] = muscleSegment(e.primary[0], q)
  return (
    <svg viewBox="0 0 220 170" style={{ width: '100%', display: 'block' }} role="img" aria-label={`عرض حركة ${e.ar}`}>
      {/* الأرض */}
      <line x1={8} y1={152} x2={212} y2={152} stroke="var(--line)" strokeWidth={2} />
      {demo.frame?.map(([x1, y1, x2, y2], i) => (
        <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--text-3)" strokeWidth={4} strokeLinecap="round" opacity={0.6} />
      ))}
      {demo.bench && (
        <g stroke="var(--text-3)" strokeWidth={5} strokeLinecap="round" opacity={0.75}>
          <line x1={demo.bench[0]} y1={demo.bench[1]} x2={demo.bench[2]} y2={demo.bench[3]} />
          <line x1={demo.bench[0] + 8} y1={demo.bench[1]} x2={demo.bench[0] + 8} y2={152} strokeWidth={3} />
          <line x1={demo.bench[2] - 8} y1={demo.bench[3]} x2={demo.bench[2] - 8} y2={152} strokeWidth={3} />
        </g>
      )}
      {demo.barY != null && (
        <g stroke="var(--text-3)" strokeWidth={4} strokeLinecap="round" opacity={0.8}>
          <line x1={56} y1={demo.barY} x2={164} y2={demo.barY} />
          <line x1={60} y1={demo.barY} x2={60} y2={152} strokeWidth={3} opacity={0.5} />
          <line x1={160} y1={demo.barY} x2={160} y2={152} strokeWidth={3} opacity={0.5} />
        </g>
      )}
      {demo.plate && (
        <line x1={demo.plate[0]} y1={demo.plate[1] - 26} x2={demo.plate[0]} y2={demo.plate[1] + 26} stroke="var(--text-3)" strokeWidth={6} strokeLinecap="round" opacity={0.75} />
      )}
      {demo.treadmill && (
        <g stroke="var(--text-3)" strokeWidth={4} strokeLinecap="round" opacity={0.8}>
          <line x1={36} y1={150} x2={168} y2={150} strokeWidth={6} />
          <line x1={162} y1={150} x2={150} y2={84} />
          <line x1={138} y1={80} x2={164} y2={80} />
        </g>
      )}
      {demo.bike && (
        <g stroke="var(--text-3)" fill="none" strokeWidth={3} opacity={0.85}>
          <circle cx={72} cy={132} r={19} />
          <circle cx={158} cy={132} r={19} />
          <path d="M72 132 L104 92 L158 132 M104 92 L146 84 M96 88 L112 88" />
        </g>
      )}
      {demo.anchor && (demo.prop === 'cable' || demo.prop === 'band') && (
        <g stroke={demo.prop === 'band' ? 'var(--accent-text)' : 'var(--text-3)'} strokeWidth={2.5}
          strokeDasharray={demo.prop === 'band' ? '5 4' : undefined} opacity={0.9}>
          <line x1={demo.anchor[0]} y1={demo.anchor[1]} x2={demo.anchor[0]} y2={152} stroke="var(--text-3)" strokeWidth={3} opacity={0.45} />
          <line x1={demo.anchor[0]} y1={demo.anchor[1]} x2={q.ha[0]} y2={q.ha[1]} />
          <circle cx={demo.anchor[0]} cy={demo.anchor[1]} r={4} fill="var(--surface-2)" />
        </g>
      )}
      {/* الأطراف البعيدة */}
      {line([q.sh, q.el2, q.ha2], 'var(--text-3)', 6, 0.55)}
      {line([q.hip, q.kn2, q.ft2], 'var(--text-3)', 7, 0.55)}
      {/* الجذع والرأس */}
      {line([q.neck, q.hip], 'var(--text)', 10)}
      <circle cx={q.head[0]} cy={q.head[1]} r={11} fill="var(--surface-2)" stroke="var(--text)" strokeWidth={3} />
      {/* الأطراف القريبة */}
      {line([q.hip, q.kn, q.ft], 'var(--text)', 8)}
      {line([q.sh, q.el, q.ha], 'var(--text)', 7)}
      {/* تظليل العضلة المستهدفة */}
      {line([m1, m2], 'var(--accent)', 6, 0.95)}
      {/* الأداة في اليد */}
      <Weight at={q.ha} kind={demo.prop} />
      {demo.prop === 'dumbbell' && <Weight at={q.ha2} kind={demo.prop} />}
    </svg>
  )
}

export default function ExerciseDemo({ e, block = false }: { e: Exercise; block?: boolean }) {
  const [open, setOpen] = useState(false)
  const [playing, setPlaying] = useState(true)
  const [phase, setPhase] = useState(0)
  const raf = useRef(0)

  useEffect(() => {
    if (!open || !playing) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setPhase(0.5); return }
    const start = performance.now()
    const tick = (now: number) => {
      const t = ((now - start) % PERIOD) / PERIOD
      setPhase(t < 0.5 ? t * 2 : 2 - t * 2)
      raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [open, playing])

  return (
    <>
      <button
        type="button"
        className={`btn btn-ghost btn-sm${block ? ' btn-block' : ''}`}
        aria-label={`عرض حركة ${e.ar}`}
        style={block ? undefined : { flex: 'none' }}
        onClick={() => { setPlaying(true); setOpen(true) }}
      >
        <Play size={16} /> عرض الحركة
      </button>
      <Sheet open={open} title={`حركة: ${e.ar}`} onClose={() => setOpen(false)}>
        {open && (
          <div className="stack" style={{ gap: 10 }}>
            <div style={{ borderRadius: 12, background: 'var(--surface-2)', padding: 8 }}>
              <DemoFigure e={e} phase={phase} />
            </div>
            <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="chip">العضلة: {e.primary.map((m) => MUSCLE_AR[m]).join('، ')}</span>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPlaying((v) => !v)}>
                {playing ? <><Pause size={15} /> إيقاف</> : <><Play size={15} /> تشغيل</>}
              </button>
            </div>
            <ol className="ol">{e.steps.slice(0, 3).map((s) => <li key={s}>{s}</li>)}</ol>
            <p className="faint" style={{ textAlign: 'center' }}>عرض حركة أصلي من ناديي — يعمل دون إنترنت.</p>
          </div>
        )}
      </Sheet>
    </>
  )
}
