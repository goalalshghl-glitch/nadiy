import { describe, expect, it } from 'vitest'
import { suggest, workingWeight, type PastSession, type ProgressionInput } from './progression'
import { getExercise } from '../workouts/library'

const S = (w: number | null, ...reps: number[]): PastSession => ({ sets: reps.map((r) => ({ weightKg: w, reps: r })), effort: 'ok', pain: false })
const inp = (id: string, history: PastSession[], o: Partial<ProgressionInput> = {}): ProgressionInput => ({
  exercise: getExercise(id), target: { sets: 3, repsMin: 8, repsMax: 12 }, history, ageGroup: 'adult', experience: 'intermediate', ...o,
})

describe('محرك زيادة الحمل', () => {
  it('بدون سجل: بداية دون رقم مخترع', () => {
    const s = suggest(inp('bb_bench', []))
    expect(s.action).toBe('start'); expect(s.weightKg).toBeNull()
  })
  it('أكمل كل المجموعات بالحد الأعلى → زيادة ضمن 2–10%', () => {
    const s = suggest(inp('bb_bench', [S(60, 12, 12, 12)]))
    expect(s.action).toBe('increase')
    const pct = (s.weightKg! - 60) / 60
    expect(pct).toBeGreaterThanOrEqual(0.02); expect(pct).toBeLessThanOrEqual(0.1)
  })
  it('الأرجل المركبة: زيادة أكبر (5%)', () => {
    const s = suggest(inp('bb_squat', [S(100, 12, 12, 12)]))
    expect(s.weightKg).toBe(105)
  })
  it('مجموعة واحدة ناقصة → تثبيت', () => {
    expect(suggest(inp('bb_bench', [S(60, 12, 12, 10)])).action).toBe('hold')
  })
  it('مجموعات أقل من المخطط → لا زيادة حتى لو التكرارات عالية', () => {
    expect(suggest(inp('bb_bench', [S(60, 12, 12)])).action).toBe('hold')
  })
  it('الألم يمنع الزيادة', () => {
    const s = suggest(inp('bb_bench', [{ ...S(60, 12, 12, 12), pain: true }]))
    expect(s.action).toBe('hold'); expect(s.reason).toContain('ألم')
  })
  it('جلسة صعبة جدًا تمنع الزيادة', () => {
    expect(suggest(inp('bb_bench', [{ ...S(60, 12, 12, 12), effort: 'very_hard' }])).action).toBe('hold')
  })
  it('تحت الحد الأدنى مرة → تثبيت، ومرتين → تخفيف ~10%', () => {
    expect(suggest(inp('bb_bench', [S(60, 6, 6, 7)])).action).toBe('hold')
    const s = suggest(inp('bb_bench', [S(60, 6, 6, 7), S(60, 7, 6, 6)]))
    expect(s.action).toBe('decrease'); expect(s.weightKg).toBe(55)
  })
  it('المراهق: إذا كانت أصغر زيادة > 10% يزيد التكرارات بدل الوزن', () => {
    const s = suggest(inp('db_curl', [S(8, 12, 12, 12)], { ageGroup: 'adolescent' }))
    expect(s.action).toBe('more_reps'); expect(s.weightKg).toBe(8)
  })
  it('البالغ المتوسط مع وزن خفيف: يزيد أصغر خطوة ويبدأ من الحد الأدنى', () => {
    const s = suggest(inp('db_curl', [S(8, 12, 12, 12)]))
    expect(s.action).toBe('increase'); expect(s.weightKg).toBe(10); expect(s.reps[0]).toBe(8)
  })
  it('تمرين وزن الجسم: زيادة التكرارات', () => {
    expect(suggest(inp('pushup', [S(null, 12, 12, 12)])).action).toBe('more_reps')
  })
  it('تمرين زمني: زيادة الوقت', () => {
    const s = suggest(inp('plank', [S(null, 40, 40)], { target: { sets: 2, repsMin: 20, repsMax: 40 } }))
    expect(s.action).toBe('more_time')
  })
  it('الوزن العامل = الأكثر تكرارًا', () => {
    expect(workingWeight([{ weightKg: 60, reps: 10 }, { weightKg: 60, reps: 9 }, { weightKg: 50, reps: 12 }])).toBe(60)
    expect(workingWeight([{ weightKg: null, reps: 10 }])).toBeNull()
  })
  it('كل اقتراح يسجّل المدخلات والمرجع والتاريخ', () => {
    const s = suggest(inp('bb_bench', [S(60, 12, 12, 12)]))
    expect(s.refId).toBe('acsm_progression_2009'); expect(Object.keys(s.inputs).length).toBeGreaterThan(2); expect(s.computedAt).toBeTruthy()
  })
})
