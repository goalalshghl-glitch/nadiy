import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BookOpen, Clock, Dumbbell, History, Play, RefreshCw } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { Plan, Profile } from '../../../db/db'
import * as tr from '../../../db/training'
import { estimateMinutes, weeklySets, type PlanDay } from '../../../engine/training'
import { alternativesFor, getExercise } from '../../../workouts/library'
import { MUSCLE_AR, type Muscle } from '../../../workouts/muscles'
import { getReference } from '../../../references/references'
import { Note, Sheet } from '../../components/ui'
import MuscleMap from '../../components/MuscleMap'
import { ExCard, fmtRest, fmtTarget, usePlanInput } from './common'

export default function Train({ profile }: { profile: Profile }) {
  const input = usePlanInput(profile)
  const plan = useLiveQuery(tr.activePlan, [], null)
  const active = useLiveQuery(tr.activeSession, [])
  const done = useLiveQuery(tr.doneSessions, [], [])
  const nextKey = useLiveQuery(async () => (plan ? tr.nextDayKey(plan) : null), [plan, done.length], null)
  const [day, setDay] = useState<PlanDay | null>(null)
  const [confirmRegen, setConfirmRegen] = useState(false)
  const nav = useNavigate()

  useEffect(() => {
    if (input && plan === undefined) tr.ensurePlan(input)
  }, [input, plan])

  if (!plan || !input) return <div className="page"><h1 className="page-title">التمارين</h1></div>

  const next = plan.days.find((d) => d.key === nextKey) ?? plan.days[0]
  const vol = weeklySets(plan.days)
  const muscles = (Object.entries(vol) as [Muscle, number][]).sort((a, b) => b[1] - a[1])
  const maxVol = Math.max(...muscles.map((m) => m[1]), 1)

  const start = async () => {
    await tr.startSession(plan, next.key)
    nav('/train/session')
  }

  return (
    <div className="page">
      <header className="row between">
        <h1 className="page-title">التمارين</h1>
        <div className="row" style={{ gap: 8 }}>
          <Link to="/train/history" className="icon-btn" aria-label="سجل الجلسات"><History size={18} /></Link>
          <Link to="/train/library" className="icon-btn" aria-label="مكتبة التمارين"><BookOpen size={18} /></Link>
        </div>
      </header>

      {/* تمرين اليوم */}
      <section className="card accent stack">
        <div className="row between">
          <div className="small" style={{ fontWeight: 600 }}>{active ? 'جلسة جارية' : 'التمرين التالي'}</div>
          <span className="small row" style={{ gap: 4 }}><Clock size={14} /> ~<span className="num">{estimateMinutes(next)}</span> دقيقة</span>
        </div>
        <div className="mid" style={{ fontSize: 24 }}>{active ? active.dayName : next.name}</div>
        <div className="small">{next.items.filter((i) => !['warmup', 'mobility'].includes(getExercise(i.exerciseId).pattern)).map((i) => getExercise(i.exerciseId).ar).join(' · ')}</div>
        {active ? (
          <Link to="/train/session" className="btn" style={{ background: 'var(--accent-ink)', color: 'var(--accent)' }}><Play size={18} /> تابع الجلسة</Link>
        ) : (
          <button className="btn" style={{ background: 'var(--accent-ink)', color: 'var(--accent)' }} onClick={start}><Play size={18} /> ابدأ التمرين</button>
        )}
      </section>

      {plan.notes.map((n) => <Note key={n} kind="info">{n}</Note>)}

      {/* الجدول */}
      <div className="section-title">جدولك: {plan.split}<span className="faint">{done.length} جلسة منجزة</span></div>
      <div className="day-rail" role="list">
        {plan.days.map((d, i) => {
          const ex = d.items.map((x) => getExercise(x.exerciseId)).filter((x) => !['warmup', 'mobility', 'cardio'].includes(x.pattern))
          const prim = [...new Set(ex.flatMap((x) => x.primary))]
          return (
            <button key={d.key} role="listitem" className={'day-card' + (d.key === next.key ? ' next' : '')} onClick={() => setDay(d)}>
              <div className="row between" style={{ width: '100%' }}>
                <span className="faint">اليوم <span className="num">{i + 1}</span></span>
                {d.key === next.key && <span className="chip ok">التالي</span>}
              </div>
              <MuscleMap primary={prim} height={96} />
              <b>{d.name}</b>
              <div className="row" style={{ gap: 6 }}>
                <span className="chip"><Clock size={12} /> <span className="num">{estimateMinutes(d)}</span> د</span>
                <span className="chip"><Dumbbell size={12} /> <span className="num">{ex.length}</span></span>
              </div>
            </button>
          )
        })}
      </div>

      {/* الحجم الأسبوعي */}
      <div className="section-title">المجموعات الأسبوعية لكل عضلة</div>
      <section className="card stack" style={{ gap: 10 }}>
        {muscles.slice(0, 10).map(([m, v]) => (
          <div key={m} className="row" style={{ gap: 10 }}>
            <span className="small" style={{ width: 96 }}>{MUSCLE_AR[m]}</span>
            <div className="bar"><i style={{ width: `${(v / maxVol) * 100}%` }} /></div>
            <span className="num small" style={{ width: 28, textAlign: 'left' }}>{Math.round(v)}</span>
          </div>
        ))}
        <details className="explain">
          <summary>كيف حُسبت؟</summary>
          <p className="small muted">مجموع المجموعات المخططة أسبوعيًا: العضلة الأساسية = مجموعة كاملة، المساعدة = نصف. للمقارنة: {getReference('schoenfeld_volume_2017').extracted}</p>
          <ul className="small" style={{ paddingInlineStart: 16, marginTop: 6 }}>
            {plan.basis.map((id) => { const r = getReference(id); return <li key={id}><a href={r.url} target="_blank" rel="noreferrer">{r.authority}</a></li> })}
          </ul>
        </details>
      </section>

      <button className="btn btn-ghost" onClick={() => setConfirmRegen(true)}><RefreshCw size={16} /> إعادة توليد الجدول من بياناتي</button>

      <Sheet open={!!day} title={day?.name ?? ''} onClose={() => setDay(null)}>
        {day && <DayEditor plan={plan} day={day} available={input.available} onStart={async () => { await tr.startSession(plan, day.key); nav('/train/session') }} disabled={!!active} />}
      </Sheet>

      <Sheet open={confirmRegen} title="إعادة توليد الجدول" onClose={() => setConfirmRegen(false)}>
        <div className="stack">
          <p className="muted">سيُبنى جدول جديد حسب خبرتك وأيامك وأدواتك وهدفك الحالي. الجدول الحالي يُؤرشف، وسجل جلساتك يبقى كما هو.</p>
          <button className="btn btn-primary" onClick={async () => { await tr.createPlan(input); setConfirmRegen(false) }}><Dumbbell size={18} /> توليد جدول جديد</button>
        </div>
      </Sheet>
    </div>
  )
}

function DayEditor(props: { plan: Plan; day: PlanDay; available: Set<string>; onStart: () => void; disabled: boolean }) {
  const [swap, setSwap] = useState<number | null>(null)
  const day = props.plan.days.find((d) => d.key === props.day.key) ?? props.day
  if (swap != null) {
    const cur = day.items[swap]
    const alts = alternativesFor(cur.exerciseId, props.available)
    return (
      <div className="stack">
        <p className="muted small">بدائل «{getExercise(cur.exerciseId).ar}» المتاحة بأدواتك:</p>
        {alts.length === 0 && <Note>لا توجد بدائل متاحة بأدواتك الحالية.</Note>}
        {alts.map((a) => (
          <ExCard key={a.id} e={a} onClick={async () => { await tr.replacePlanExercise(props.plan.id, day.key, swap, a.id); setSwap(null) }} />
        ))}
        <button className="btn btn-ghost" onClick={() => setSwap(null)}>رجوع</button>
      </div>
    )
  }
  return (
    <div className="stack">
      {day.items.map((it, i) => {
        const e = getExercise(it.exerciseId)
        return (
          <ExCard key={i} e={e} onClick={() => setSwap(i)}
            extra={`${it.sets} × ${fmtTarget(e, it.repsMin, it.repsMax)} · راحة ${fmtRest(it.restSec)}`}
            right={<span className="link-btn">استبدال</span>} />
        )
      })}
      <button className="btn btn-primary" disabled={props.disabled} onClick={props.onStart}><Play size={18} /> ابدأ هذا اليوم</button>
      {props.disabled && <p className="faint">لديك جلسة جارية؛ أنهِها أولًا.</p>}
    </div>
  )
}
