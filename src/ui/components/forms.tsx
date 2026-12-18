import { useState } from 'react'
import { Field, Note, Seg } from './ui'
import { validateCircumference, validateProfile, validateWeight, type Sex } from '../../engine/body'
import { checkGoal, GOAL_AR, type GoalCheck, type GoalType } from '../../engine/goals'
import type { Activity, Experience, GymType, Measurement, Profile } from '../../db/db'
import { ACTIVITY_AR, ACTIVITY_HINT, EQUIPMENT, EXPERIENCE_AR, GYM_AR } from '../labels'
import { today, type MeasurementInput } from '../../db/repo'

const numOrNull = (s: string) => (s.trim() === '' ? null : Number(s))

// ---------------- البيانات الأساسية ----------------
export type BasicsValue = { name: string; birthDate: string; sex: Sex | null; heightCm: string }

export function BasicsFields(props: { v: BasicsValue; set: (v: BasicsValue) => void }) {
  const { v, set } = props
  return (
    <div className="stack">
      <Field label="الاسم">
        <input className="input" value={v.name} onChange={(e) => set({ ...v, name: e.target.value })} autoComplete="given-name" />
      </Field>
      <Field label="تاريخ الميلاد" hint="يُستخدم لاختيار المعايير المناسبة لعمرك">
        <input className="input" type="date" value={v.birthDate} max={today()} onChange={(e) => set({ ...v, birthDate: e.target.value })} />
      </Field>
      <Seg label="الجنس (يُستخدم في المعادلات التي تحتاجه فقط)" value={v.sex} onChange={(s) => set({ ...v, sex: s })}
        options={[{ value: 'male', label: 'ذكر' }, { value: 'female', label: 'أنثى' }]} />
      <Field label="الطول (سم)">
        <input className="input" type="number" inputMode="decimal" value={v.heightCm} onChange={(e) => set({ ...v, heightCm: e.target.value })} />
      </Field>
    </div>
  )
}

export function basicsErrors(v: BasicsValue) {
  return validateProfile({ name: v.name, birthDate: v.birthDate, heightCm: Number(v.heightCm) })
}

// ---------------- التدريب ----------------
export type TrainingValue = { experience: Experience; trainingDays: number; activity: Activity; gymType: GymType; equipment: string[] }

export function TrainingFields(props: { v: TrainingValue; set: (v: TrainingValue) => void }) {
  const { v, set } = props
  const toggle = (e: string) => set({ ...v, equipment: v.equipment.includes(e) ? v.equipment.filter((x) => x !== e) : [...v.equipment, e] })
  return (
    <div className="stack">
      <Seg label="مستوى الخبرة" value={v.experience} onChange={(x) => set({ ...v, experience: x })}
        options={(Object.keys(EXPERIENCE_AR) as Experience[]).map((k) => ({ value: k, label: EXPERIENCE_AR[k] }))} />
      <Seg label="أيام التدريب في الأسبوع" value={v.trainingDays} onChange={(x) => set({ ...v, trainingDays: x })}
        options={[2, 3, 4, 5, 6].map((n) => ({ value: n, label: String(n) }))} />
      <Seg label="النشاط اليومي خارج التمرين" value={v.activity} onChange={(x) => set({ ...v, activity: x })}
        options={(Object.keys(ACTIVITY_AR) as Activity[]).map((k) => ({ value: k, label: ACTIVITY_AR[k] }))} />
      <small className="field-hint">{ACTIVITY_HINT[v.activity]}</small>
      <Seg label="مكان التدريب" value={v.gymType} onChange={(x) => set({ ...v, gymType: x })}
        options={(Object.keys(GYM_AR) as GymType[]).map((k) => ({ value: k, label: GYM_AR[k] }))} />
      {v.gymType !== 'bodyweight' && (
        <div className="field">
          <span>الأجهزة المتوفرة</span>
          <div className="seg">
            {EQUIPMENT.map((e) => (
              <button type="button" key={e} aria-pressed={v.equipment.includes(e)} onClick={() => toggle(e)}>{e}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ---------------- الهدف ----------------
export type GoalValue = { type: GoalType | null; target: string; note: string }

export function GoalFields(props: { v: GoalValue; set: (v: GoalValue) => void; birthDate: string }) {
  const { v, set, birthDate } = props
  const checks = safeChecks(birthDate)
  const cur = v.type && checks ? checks[v.type] : null
  return (
    <div className="stack">
      <Seg label="هدفك الرياضي" value={v.type} onChange={(t) => set({ ...v, type: t })}
        options={(Object.keys(GOAL_AR) as GoalType[]).map((g) => ({ value: g, label: GOAL_AR[g], disabled: checks ? !checks[g].allowed : false }))} />
      {checks && !checks.cut.allowed && <Note kind="info">{checks.cut.notes[0]}</Note>}
      {cur?.notes.filter(() => cur.allowed).map((n) => <Note key={n} kind="info">{n}</Note>)}
      {cur?.allowTargetWeight && v.type !== 'fitness' && (
        <Field label="وزن مستهدف (اختياري)" hint="الوزن ليس المقياس الوحيد؛ نتابع القياسات والأداء أيضًا">
          <input className="input" type="number" inputMode="decimal" value={v.target} onChange={(e) => set({ ...v, target: e.target.value })} />
        </Field>
      )}
      <Field label="ملاحظة (اختياري)">
        <input className="input" value={v.note} onChange={(e) => set({ ...v, note: e.target.value })} />
      </Field>
    </div>
  )
}

function safeChecks(birthDate: string): Record<GoalType, GoalCheck> | null {
  try {
    return Object.fromEntries((Object.keys(GOAL_AR) as GoalType[]).map((g) => [g, checkGoal(g, birthDate)])) as Record<GoalType, GoalCheck>
  } catch {
    return null // تاريخ ميلاد غير صالح
  }
}

export function goalTargetOrNull(v: GoalValue, birthDate: string): number | null {
  if (!v.type) return null
  const c = checkGoal(v.type, birthDate)
  if (!c.allowTargetWeight || v.type === 'fitness') return null
  return numOrNull(v.target)
}

export function goalError(v: GoalValue, birthDate: string): string | null {
  if (!v.type) return 'اختر هدفًا'
  const t = goalTargetOrNull(v, birthDate)
  if (t != null) return validateWeight(t)
  return null
}

// ---------------- القياس ----------------
type MV = { date: string; weight: string; waist: string; chest: string; arm: string; hip: string; thigh: string; note: string }

export function fromMeasurement(m?: Measurement): MV {
  const s = (n: number | null | undefined) => (n == null ? '' : String(n))
  return { date: m?.date ?? today(), weight: s(m?.weightKg), waist: s(m?.waistCm), chest: s(m?.chestCm), arm: s(m?.armCm), hip: s(m?.hipCm), thigh: s(m?.thighCm), note: m?.note ?? '' }
}

export function MeasurementForm(props: { initial?: Measurement; onSubmit: (m: MeasurementInput) => Promise<void> }) {
  const [v, set] = useState<MV>(fromMeasurement(props.initial))
  const [more, setMore] = useState(!!props.initial && [props.initial.waistCm, props.initial.chestCm, props.initial.armCm, props.initial.hipCm, props.initial.thighCm].some((x) => x != null))
  const [busy, setBusy] = useState(false)
  const m: MeasurementInput = {
    date: v.date, weightKg: Number(v.weight), waistCm: numOrNull(v.waist), chestCm: numOrNull(v.chest), armCm: numOrNull(v.arm), hipCm: numOrNull(v.hip), thighCm: numOrNull(v.thigh), note: v.note.trim(),
  }
  const errors = [
    v.weight ? validateWeight(m.weightKg) : 'أدخل الوزن',
    !v.date || v.date > today() ? 'التاريخ غير صالح' : null,
    validateCircumference(m.waistCm, 'الخصر'), validateCircumference(m.chestCm, 'الصدر'), validateCircumference(m.armCm, 'الذراع'),
    validateCircumference(m.hipCm, 'الورك'), validateCircumference(m.thighCm, 'الفخذ'),
  ].filter(Boolean) as string[]
  const num = (k: keyof MV, label: string) => (
    <Field label={label}><input className="input" type="number" inputMode="decimal" value={v[k]} onChange={(e) => set({ ...v, [k]: e.target.value })} /></Field>
  )
  return (
    <form className="stack" onSubmit={async (e) => { e.preventDefault(); if (errors.length) return; setBusy(true); try { await props.onSubmit(m) } finally { setBusy(false) } }}>
      <div className="grid2">
        {num('weight', 'الوزن (كجم)')}
        <Field label="التاريخ"><input className="input" type="date" value={v.date} max={today()} onChange={(e) => set({ ...v, date: e.target.value })} /></Field>
      </div>
      {!more ? (
        <button type="button" className="link-btn" style={{ alignSelf: 'flex-start' }} onClick={() => setMore(true)}>+ إضافة قياسات الجسم (سم)</button>
      ) : (
        <div className="grid2">
          {num('waist', 'الخصر')}{num('chest', 'الصدر')}{num('arm', 'الذراع')}{num('hip', 'الورك')}{num('thigh', 'الفخذ')}
        </div>
      )}
      <Field label="ملاحظة (اختياري)"><input className="input" value={v.note} onChange={(e) => set({ ...v, note: e.target.value })} /></Field>
      {v.weight && errors.length > 0 && <Note kind="warn">{errors[0]}</Note>}
      <button className="btn btn-primary btn-block" disabled={errors.length > 0 || busy}>حفظ القياس</button>
    </form>
  )
}

export function profileToForms(p: Profile): { basics: BasicsValue; training: TrainingValue } {
  return {
    basics: { name: p.name, birthDate: p.birthDate, sex: p.sex, heightCm: String(p.heightCm) },
    training: { experience: p.experience, trainingDays: p.trainingDays, activity: p.activity, gymType: p.gymType, equipment: p.equipment },
  }
}
