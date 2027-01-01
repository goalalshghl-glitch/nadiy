import { useMemo } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import type { Profile } from '../../../db/db'
import * as tr from '../../../db/training'
import { prescribe } from '../../../engine/training'
import { EXERCISES, alternativesFor } from '../../../workouts/library'
import { EQUIP_AR, GROUP_AR, MUSCLE_AR, availableEquipment } from '../../../workouts/muscles'
import { getReference } from '../../../references/references'
import MuscleMap from '../../components/MuscleMap'
import ExerciseDemo from '../../components/ExerciseDemo'
import { fmtDate } from '../../labels'
import { BackHeader, ExCard, fmtRest, fmtTarget, usePlanInput } from './common'

const LEVEL = ['', 'مبتدئ', 'متوسط', 'متقدم']

export default function ExerciseDetail({ profile }: { profile: Profile }) {
  const { id = '' } = useParams()
  const e = EXERCISES[id]
  const input = usePlanInput(profile)
  const available = useMemo(() => availableEquipment(profile.gymType, profile.equipment), [profile])
  const hist = useLiveQuery(() => (e ? tr.exerciseHistory(e.id, 5) : []), [id], [])
  if (!e) return <Navigate to="/train/library" />
  const p = input ? prescribe(e, input) : null
  const ref = p ? getReference(p.refId) : null
  const alts = alternativesFor(e.id, available)

  return (
    <div className="page">
      <BackHeader title={e.ar} to="/train/library" />
      <section className="card stack" style={{ alignItems: 'center' }}>
        <MuscleMap primary={e.primary} secondary={e.secondary} height={210} labels title={`العضلات: ${e.primary.map((m) => MUSCLE_AR[m]).join('، ')}`} />
        <div dir="ltr" className="faint">{e.en}</div>
        <div className="row" style={{ flexWrap: 'wrap', justifyContent: 'center', gap: 6 }}>
          <span className="chip">{GROUP_AR[e.group]}</span>
          <span className="chip">{LEVEL[e.level]}</span>
          {e.equipment.map((q) => <span key={q} className="chip">{EQUIP_AR[q]}</span>)}
        </div>
        <ExerciseDemo e={e} block />
      </section>

      <section className="card stack" style={{ gap: 6 }}>
        <div><span className="dot" />الأساسية: {e.primary.map((m) => MUSCLE_AR[m]).join('، ')}</div>
        {e.secondary.length > 0 && <div className="muted"><span className="dot soft" />المساعدة: {e.secondary.map((m) => MUSCLE_AR[m]).join('، ')}</div>}
        <p className="muted small" style={{ marginTop: 4 }}>{e.desc}</p>
      </section>

      {p && (
        <section className="card stack" style={{ gap: 8 }}>
          <div className="card-label">المقترح لك</div>
          <div className="stat3">
            <div><b className="num">{p.sets}</b><span>مجموعات</span></div>
            <div><b className="num">{fmtTarget(e, p.repsMin, p.repsMax)}</b><span>{e.measure === 'time' ? 'المدة' : 'تكرار'}</span></div>
            <div><b className="num">{fmtRest(p.restSec)}</b><span>راحة</span></div>
          </div>
          {ref && <p className="faint">المرجع: <a href={ref.url} target="_blank" rel="noreferrer">{ref.authority}</a> — {ref.extracted}</p>}
        </section>
      )}

      <div className="section-title">طريقة الأداء</div>
      <section className="card"><ol className="ol">{e.steps.map((s) => <li key={s}>{s}</li>)}</ol></section>

      {e.mistakes.length > 0 && <>
        <div className="section-title">أخطاء شائعة</div>
        <section className="card"><ul className="ul-x stack" style={{ gap: 6 }}>{e.mistakes.map((s) => <li key={s}>{s}</li>)}</ul></section>
      </>}

      <div className="section-title">أداؤك السابق</div>
      <section className="card list" style={{ paddingBlock: 4 }}>
        {hist.length === 0 && <p className="muted" style={{ padding: '8px 0' }}>لم تسجّل هذا التمرين بعد.</p>}
        {hist.map((h) => (
          <div key={h.sessionId} className="list-item">
            <div className="grow">
              <div className="small" style={{ fontWeight: 600 }}>{fmtDate(h.date)}</div>
              <div className="faint num" dir="ltr" style={{ textAlign: 'right', display: 'block' }}>{h.sets.map((s) => (s.weightKg ? `${s.weightKg}kg × ${s.reps}` : `${s.reps}`)).join('  ·  ')}</div>
            </div>
          </div>
        ))}
      </section>

      {alts.length > 0 && <>
        <div className="section-title">بدائل متاحة بأدواتك</div>
        <div className="stack" style={{ gap: 8 }}>{alts.slice(0, 4).map((a) => <ExCard key={a.id} e={a} to={`/train/ex/${a.id}`} />)}</div>
      </>}

      <p className="faint">الرسم التوضيحي أصلي ويُظهر العضلات المستهدفة، وعرض الحركة أصلي من ناديي ويعمل دون إنترنت.</p>
    </div>
  )
}
