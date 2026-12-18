import { Fragment } from 'react'
import { useEffect, useRef, useState } from 'react'
import { Camera, Pencil, Plus, Trash2 } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { Goal, Measurement, Profile } from '../../db/db'
import * as repo from '../../db/repo'
import { ageAt, ageGroup, assessBmi, assessWaistToHeight, type Assessment } from '../../engine/body'
import { assessBmiForAge } from '../../engine/growth'
import { GOAL_AR } from '../../engine/goals'
import { getReference } from '../../references/references'
import { Avatar, Note, Num, resizeImage, Sheet } from '../components/ui'
import { BasicsFields, basicsErrors, GoalFields, goalError, goalTargetOrNull, MeasurementForm, profileToForms, TrainingFields, type GoalValue } from '../components/forms'
import { ACTIVITY_AR, EXPERIENCE_AR, fmtDate, GYM_AR } from '../labels'

function AssessmentCard({ a, render }: { a: Assessment<unknown>; render: React.ReactNode }) {
  const ref = a.referenceId ? getReference(a.referenceId) : null
  const fmt = (v: unknown) => (v == null ? '—' : String(v))
  const INPUT_AR: Record<string, string> = { weightKg: 'الوزن', heightCm: 'الطول', ageYears: 'العمر', ageMonths: 'العمر بالأشهر', sex: 'الجنس', waistCm: 'الخصر' }
  return (
    <div className="card stack">
      <div className="card-label">{a.label}</div>
      {render}
      {a.warnings.map((w) => <Note key={w} kind="warn">{w}</Note>)}
      <details className="explain">
        <summary>كيف حُسبت؟</summary>
        <div className="stack" style={{ gap: 8 }}>
          <dl className="kv">
            {Object.entries(a.inputs).map(([k, v]) => (<Fragment key={k}><dt>{INPUT_AR[k] ?? k}</dt><dd>{fmt(v)}</dd></Fragment>))}
            <dt>القاعدة</dt><dd>{a.rule}</dd>
            <dt>الحساب</dt><dd className="num">{new Date(a.computedAt).toLocaleString('en-GB')}</dd>
          </dl>
          {a.limitations.map((l) => <div key={l} className="faint">• {l}</div>)}
          {ref && <div className="faint">المرجع: <a href={ref.url} target="_blank" rel="noreferrer">{ref.authority}</a> — {ref.ageRange}</div>}
        </div>
      </details>
    </div>
  )
}

export default function ProfilePage({ profile }: { profile: Profile }) {
  const ms = useLiveQuery(repo.listMeasurements, [], [] as Measurement[])
  const goals = useLiveQuery(repo.goalHistory, [], [] as Goal[])
  const [edit, setEdit] = useState<null | 'basics' | 'training' | 'goal' | 'measure'>(null)
  const [editM, setEditM] = useState<Measurement | undefined>()
  const [confirmDel, setConfirmDel] = useState<Measurement | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const forms = profileToForms(profile)
  const [basics, setBasics] = useState(forms.basics)
  const [training, setTraining] = useState(forms.training)
  const [goalV, setGoalV] = useState<GoalValue>({ type: null, target: '', note: '' })

  useEffect(() => { if (location.hash.includes('body')) document.getElementById('body')?.scrollIntoView() }, [])

  const save = async (patch: Partial<Profile>) => {
    const { id: _i, createdAt: _c, updatedAt: _u, ...rest } = profile
    await repo.saveProfile({ ...rest, ...patch })
  }
  const openEdit = (k: 'basics' | 'training') => { const f = profileToForms(profile); setBasics(f.basics); setTraining(f.training); setEdit(k) }

  const last = ms[0]
  const lastWaist = ms.find((m) => m.waistCm != null)
  const age = ageAt(profile.birthDate)
  const bmiA = last ? assessBmi({ weightKg: last.weightKg, heightCm: profile.heightCm, birthDate: profile.birthDate, sex: profile.sex }) : null
  const growth = last && ageGroup(ageAt(profile.birthDate)) !== 'adult' && ageAt(profile.birthDate).years >= 5 ? assessBmiForAge({ weightKg: last.weightKg, heightCm: profile.heightCm, birthDate: profile.birthDate, sex: profile.sex }) : null
  const whtr = assessWaistToHeight({ waistCm: lastWaist?.waistCm ?? null, heightCm: profile.heightCm, birthDate: profile.birthDate })
  const active = goals.find((g) => g.status === 'active')
  const bErr = basicsErrors(basics)

  return (
    <div className="page">
      <h1 className="page-title">ملفي</h1>

      <section className="card row">
        <button onClick={() => fileRef.current?.click()} style={{ position: 'relative' }} aria-label="تغيير الصورة">
          <Avatar name={profile.name} src={profile.avatar} size="lg" />
          <span className="icon-btn" style={{ position: 'absolute', bottom: -4, insetInlineStart: -4, width: 30, height: 30, background: 'var(--accent)', color: 'var(--accent-ink)' }}><Camera size={14} /></span>
        </button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) await save({ avatar: await resizeImage(f) }); e.target.value = '' }} />
        <div className="grow" style={{ flex: 1 }}>
          <div className="mid">{profile.name}</div>
          <div className="faint"><span className="num">{age.years}</span> سنة · <span className="num">{profile.heightCm}</span> سم{profile.sex ? ` · ${profile.sex === 'male' ? 'ذكر' : 'أنثى'}` : ''}</div>
        </div>
        <button className="icon-btn" onClick={() => openEdit('basics')} aria-label="تعديل البيانات"><Pencil size={16} /></button>
      </section>

      {/* الهدف */}
      <div className="section-title">الهدف <button className="link-btn" onClick={() => { setGoalV({ type: null, target: '', note: '' }); setEdit('goal') }}>تغيير الهدف</button></div>
      <section className="card list">
        {goals.length === 0 && <p className="muted">لا يوجد هدف.</p>}
        {goals.map((g) => (
          <div className="list-item" key={g.id}>
            <div className="grow">
              <div style={{ fontWeight: 600 }}>{GOAL_AR[g.type]}{g.targetWeightKg ? <> · <Num v={g.targetWeightKg} /> كجم</> : null}</div>
              <div className="faint">{fmtDate(g.startDate)}{g.endedAt ? ` — ${fmtDate(g.endedAt.slice(0, 10))}` : ''}</div>
            </div>
            <span className={'chip' + (g.status === 'active' ? ' ok' : '')}>{g.status === 'active' ? 'الحالي' : 'سابق'}</span>
          </div>
        ))}
      </section>

      {/* التدريب */}
      <div className="section-title">التدريب والنشاط <button className="link-btn" onClick={() => openEdit('training')}>تعديل</button></div>
      <section className="card">
        <dl className="kv">
          <dt>الخبرة</dt><dd>{EXPERIENCE_AR[profile.experience]}</dd>
          <dt>أيام التدريب</dt><dd><span className="num">{profile.trainingDays}</span> أيام أسبوعيًا</dd>
          <dt>النشاط اليومي</dt><dd>{ACTIVITY_AR[profile.activity]}</dd>
          <dt>المكان</dt><dd>{GYM_AR[profile.gymType]}</dd>
          {profile.equipment.length > 0 && <><dt>الأجهزة</dt><dd>{profile.equipment.join('، ')}</dd></>}
        </dl>
      </section>

      {/* تقييم الجسم */}
      <div className="section-title" id="body">تقييم الجسم</div>
      {bmiA?.result && (
        <AssessmentCard a={bmiA} render={
          <div className="row between">
            <span className="big"><Num v={bmiA.result.value} /></span>
            <span className={'chip' + (bmiA.result.category === 'normal' ? ' ok' : bmiA.result.category ? ' warn' : '')}>{bmiA.result.categoryLabel}</span>
          </div>} />
      )}
      {growth && (
        <AssessmentCard a={growth as Assessment<unknown>} render={growth.result ? (
          <div className="row between">
            <div><span className="big num">{growth.result.percentile}</span><span className="muted"> مئين</span><div className="faint">z = <span className="num">{growth.result.z}</span> · BMI <span className="num">{growth.result.bmi}</span></div></div>
            <span className={'chip ' + (growth.result.category === 'normal' ? 'ok' : 'warn')}>{growth.result.label}</span>
          </div>) : <p className="muted small">{growth.warnings[0]}</p>} />
      )}
      <AssessmentCard a={whtr} render={whtr.result ? (
        <div className="row between">
          <span className="big"><Num v={whtr.result.value} d={2} /></span>
          <span className={'chip ' + (whtr.result.elevated ? 'warn' : 'ok')}>{whtr.result.elevated ? 'مرتفع' : 'ضمن الحد'}</span>
        </div>) : <p className="muted small">{whtr.limitations[0]}</p>} />
      <Note kind="info">لا يقدّر التطبيق نسبة الدهون من الطول والوزن؛ هذه مؤشرات فحص عامة وليست تشخيصًا.</Note>

      {/* القياسات */}
      <div className="section-title">سجل القياسات <button className="link-btn" onClick={() => { setEditM(undefined); setEdit('measure') }}><Plus size={14} style={{ verticalAlign: -2 }} /> قياس جديد</button></div>
      <section className="card list">
        {ms.map((m) => (
          <div className="list-item" key={m.id}>
            <div className="grow">
              <div style={{ fontWeight: 600 }}><Num v={m.weightKg} /> كجم{m.waistCm != null && <span className="faint"> · خصر <Num v={m.waistCm} /></span>}</div>
              <div className="faint">{fmtDate(m.date)}{m.note ? ` · ${m.note}` : ''}</div>
            </div>
            <button className="icon-btn" aria-label="تعديل" onClick={() => { setEditM(m); setEdit('measure') }}><Pencil size={15} /></button>
            <button className="icon-btn" aria-label="حذف" onClick={() => setConfirmDel(m)}><Trash2 size={15} /></button>
          </div>
        ))}
        {ms.length === 0 && <p className="muted">لا توجد قياسات.</p>}
      </section>

      {/* النوافذ */}
      <Sheet open={edit === 'basics'} title="البيانات الأساسية" onClose={() => setEdit(null)}>
        <div className="stack">
          <BasicsFields v={basics} set={setBasics} />
          {bErr.length > 0 && <Note kind="warn">{bErr[0]}</Note>}
          <button className="btn btn-primary btn-block" disabled={bErr.length > 0} onClick={async () => { await save({ name: basics.name.trim(), birthDate: basics.birthDate, sex: basics.sex, heightCm: Number(basics.heightCm) }); setEdit(null) }}>حفظ</button>
        </div>
      </Sheet>
      <Sheet open={edit === 'training'} title="التدريب والنشاط" onClose={() => setEdit(null)}>
        <div className="stack">
          <TrainingFields v={training} set={setTraining} />
          <button className="btn btn-primary btn-block" onClick={async () => { await save(training); setEdit(null) }}>حفظ</button>
        </div>
      </Sheet>
      <Sheet open={edit === 'goal'} title="هدف جديد" onClose={() => setEdit(null)}>
        <div className="stack">
          {active && <Note kind="info">سيُحفظ هدفك الحالي ({GOAL_AR[active.type]}) في سجل الأهداف.</Note>}
          <GoalFields v={goalV} set={setGoalV} birthDate={profile.birthDate} />
          <button className="btn btn-primary btn-block" disabled={!!goalError(goalV, profile.birthDate)} onClick={async () => { await repo.setGoal({ type: goalV.type!, targetWeightKg: goalTargetOrNull(goalV, profile.birthDate), note: goalV.note.trim() }); setEdit(null) }}>حفظ الهدف</button>
        </div>
      </Sheet>
      <Sheet open={edit === 'measure'} title={editM ? 'تعديل قياس' : 'قياس جديد'} onClose={() => setEdit(null)}>
        <MeasurementForm key={editM?.id ?? 'new'} initial={editM} onSubmit={async (m) => { if (editM) await repo.updateMeasurement(editM.id, m); else await repo.addMeasurement(m); setEdit(null) }} />
      </Sheet>
      <Sheet open={!!confirmDel} title="حذف القياس؟" onClose={() => setConfirmDel(null)}>
        <div className="stack">
          <p className="muted">سيُخفى قياس {confirmDel && fmtDate(confirmDel.date)} من السجل والإحصائيات.</p>
          <button className="btn btn-danger btn-block" onClick={async () => { await repo.deleteMeasurement(confirmDel!.id); setConfirmDel(null) }}>حذف</button>
          <button className="btn btn-ghost btn-block" onClick={() => setConfirmDel(null)}>إلغاء</button>
        </div>
      </Sheet>
    </div>
  )
}
