import { describe, expect, it } from 'vitest'
import { estimateMinutes, generatePlan, prescribe, weeklySets, type PlanInput } from './training'
import { availableEquipment } from '../workouts/muscles'
import { canDo, getExercise } from '../workouts/library'
import { REFERENCES } from '../references/references'

const gym = availableEquipment('full_gym', [])
const base: PlanInput = { ageGroup: 'adult', experience: 'intermediate', goal: 'muscle', trainingDays: 4, available: gym }

describe('الوصفة (مجموعات/تكرارات/راحة)', () => {
  it('بالغ مبتدئ: 8–12 تكرارًا حسب ACSM', () => {
    const p = prescribe(getExercise('bb_squat'), { ageGroup: 'adult', experience: 'beginner', goal: 'muscle' })
    expect([p.repsMin, p.repsMax]).toEqual([8, 12])
    expect(p.sets).toBeLessThanOrEqual(3)
    expect(p.refId).toBe('acsm_progression_2009')
  })
  it('الراحة: مركب 2–3 دقائق، عزل 1–2 دقيقة', () => {
    const c = prescribe(getExercise('bb_bench'), base)
    const i = prescribe(getExercise('lateral_raise'), base)
    expect(c.restSec).toBeGreaterThanOrEqual(120); expect(c.restSec).toBeLessThanOrEqual(180)
    expect(i.restSec).toBeGreaterThanOrEqual(60); expect(i.restSec).toBeLessThanOrEqual(120)
  })
  it('المراهق: تكرارات أعلى وأحمال أخف ومرجع NSCA للناشئين', () => {
    const p = prescribe(getExercise('bb_squat'), { ageGroup: 'adolescent', experience: 'beginner', goal: 'muscle' })
    expect(p.repsMin).toBeGreaterThanOrEqual(10)
    expect(p.repsMax).toBe(15)
    expect(p.refId).toBe('faigenbaum_youth_2009')
  })
  it('التوصيات تختلف بين المراهق والبالغ لنفس التمرين', () => {
    const a = prescribe(getExercise('bb_bench'), { ...base, experience: 'advanced' })
    const t = prescribe(getExercise('bb_bench'), { ...base, ageGroup: 'adolescent', experience: 'advanced' })
    expect(a).not.toEqual(t)
  })
})

describe('توليد الجدول', () => {
  it('عدد الأيام يطابق أيام التدريب', () => {
    for (const d of [1, 2, 3, 4, 5, 6, 7]) expect(generatePlan({ ...base, trainingDays: d }).days.length).toBe(d)
  })
  it('كل التمارين متاحة بأدوات المستخدم (وزن الجسم فقط)', () => {
    const av = availableEquipment('bodyweight', [])
    const p = generatePlan({ ...base, available: av, trainingDays: 3 })
    for (const d of p.days) {
      expect(d.items.length).toBeGreaterThanOrEqual(4)
      for (const it of d.items) expect(canDo(getExercise(it.exerciseId), av), it.exerciseId).toBe(true)
    }
  })
  it('لا تكرار للتمرين في نفس اليوم', () => {
    for (const days of [3, 4, 5, 6]) for (const d of generatePlan({ ...base, trainingDays: days }).days) {
      const ids = d.items.map((i) => i.exerciseId)
      expect(new Set(ids).size).toBe(ids.length)
    }
  })
  it('المبتدئ لا يحصل على تمارين متقدمة عند وجود بديل', () => {
    const p = generatePlan({ ...base, experience: 'beginner', trainingDays: 3 })
    for (const d of p.days) for (const it of d.items) expect(getExercise(it.exerciseId).level).toBe(1)
  })
  it('المراهق: 3 أيام مقاومة كحد أقصى والباقي لياقة ومرونة', () => {
    const p = generatePlan({ ...base, ageGroup: 'adolescent', trainingDays: 5 })
    expect(p.days.filter((d) => d.name.startsWith('جسم كامل')).length).toBe(3)
    expect(p.days.filter((d) => d.name.startsWith('لياقة ومرونة')).length).toBe(2)
    expect(p.basis).toContain('faigenbaum_youth_2009')
    for (const d of p.days) for (const it of d.items) expect(getExercise(it.exerciseId).level).toBeLessThanOrEqual(2)
  })
  it('هدف اللياقة يضيف تمرين لياقة لكل يوم', () => {
    const p = generatePlan({ ...base, goal: 'fitness', trainingDays: 3 })
    for (const d of p.days) expect(d.items.some((i) => getExercise(i.exerciseId).pattern === 'cardio')).toBe(true)
  })
  it('المراجع المستخدمة موجودة في المكتبة', () => {
    for (const r of generatePlan(base).basis) expect(REFERENCES[r]).toBeDefined()
  })
  it('الحجم الأسبوعي: 4 أيام متوسط ≥ 10 مجموعات للصدر والظهر والأرجل', () => {
    const v = weeklySets(generatePlan(base).days)
    expect(v.chest!).toBeGreaterThanOrEqual(10)
    expect(v.lats!).toBeGreaterThanOrEqual(10)
    expect(v.quads!).toBeGreaterThanOrEqual(10)
  })
  it('تقدير المدة منطقي (20–120 دقيقة)', () => {
    for (const d of generatePlan(base).days) { const m = estimateMinutes(d); expect(m).toBeGreaterThanOrEqual(20); expect(m).toBeLessThanOrEqual(120) }
  })
})
