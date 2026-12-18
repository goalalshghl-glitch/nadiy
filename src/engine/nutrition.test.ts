import { describe, expect, it } from 'vitest'
import { computeNutrition, macrosFor, mifflin, needsReview, youthEER, type NutritionInput } from './nutrition'
import { assessBmiForAge, classifyZ, lmsAt, zFromLms } from './growth'
import { REFERENCES } from '../references/references'

const now = new Date('2026-12-18T12:00:00')
const adult: NutritionInput = { birthDate: '1996-06-01', sex: 'male', heightCm: 180, weightKg: 80, activity: 'moderate', goal: 'maintain' }

describe('معادلات الطاقة', () => {
  it('Mifflin-St Jeor (قيم محسوبة يدويًا)', () => {
    expect(mifflin('male', 80, 180, 30)).toBe(1780)
    expect(mifflin('female', 60, 165, 25)).toBeCloseTo(1345.25)
  })
  it('EER للناشئين (IOM 2005)', () => {
    expect(youthEER('male', 15, 60, 170, 'moderate')).toBeCloseTo(3137.75, 1)
    expect(youthEER('female', 12, 40, 150, 'light')).toBeCloseTo(1879.86, 1)
  })
})

describe('خطة البالغ', () => {
  it('المحافظة: 1780 × 1.6 = 2848 → 2850 سعرة، بروتين 1.4 جم/كجم', () => {
    const p = computeNutrition(adult, now)
    expect(p.status).toBe('ok'); expect(p.method).toBe('adult_mifflin_pal')
    expect([p.kcal, p.proteinG, p.fatG, p.carbG]).toEqual([2850, 112, 95, 387])
  })
  it('التنشيف: عجز ~0.5% من الوزن أسبوعيًا، بروتين 2 جم/كجم، دهون 25%', () => {
    const p = computeNutrition({ ...adult, goal: 'cut' }, now)
    expect([p.kcal, p.proteinG, p.fatG, p.carbG]).toEqual([2410, 160, 67, 292])
    expect(p.refIds).toContain('helms_cut_2014')
    expect(p.expectedWeeklyChangeKg![0]).toBeCloseTo(-0.4, 1)
  })
  it('التنشيف لا ينزل تحت BMR أو الحد الأدنى', () => {
    const p = computeNutrition({ birthDate: '2001-01-01', sex: 'female', heightCm: 165, weightKg: 60, activity: 'sedentary', goal: 'cut' }, now)
    expect(p.kcal!).toBeGreaterThanOrEqual(1345)
    expect(p.kcal!).toBeGreaterThanOrEqual(1200)
  })
  it('بناء العضلات: فائض معتدل (0.25–0.5%/أسبوع) وبروتين 1.6 جم/كجم', () => {
    const p = computeNutrition({ ...adult, goal: 'muscle' }, now)
    expect(p.kcal).toBe(3160); expect(p.proteinG).toBe(128)
    expect(p.expectedWeeklyChangeKg).toEqual([0.2, 0.4])
  })
  it('نقص الوزن + تنشيف → لا عجز مع تحذير', () => {
    const p = computeNutrition({ ...adult, weightKg: 50, goal: 'cut' }, now)
    const m = computeNutrition({ ...adult, weightKg: 50, goal: 'maintain' }, now)
    expect(p.kcal).toBe(m.kcal); expect(p.warnings.join()).toContain('أقل من النطاق')
  })
  it('النسب ليست ثابتة: تختلف حسب الهدف', () => {
    const a = computeNutrition({ ...adult, goal: 'cut' }, now), b = computeNutrition({ ...adult, goal: 'muscle' }, now)
    expect(a.proteinG! / a.kcal!).not.toBeCloseTo(b.proteinG! / b.kcal!, 3)
  })
  it('البروتين لا يتجاوز 35% من الطاقة', () => {
    const p = computeNutrition({ ...adult, weightKg: 160, heightCm: 170, goal: 'cut', activity: 'sedentary' }, now)
    expect((p.proteinG! * 4) / p.kcal!).toBeLessThanOrEqual(0.351)
  })
  it('مجموع المغذيات يطابق السعرات (±1%)', () => {
    for (const goal of ['cut', 'muscle', 'maintain', 'recomp', 'fitness'] as const) {
      const p = computeNutrition({ ...adult, goal }, now)
      const sum = p.proteinG! * 4 + p.carbG! * 4 + p.fatG! * 9
      expect(Math.abs(sum - p.kcal!) / p.kcal!).toBeLessThan(0.01)
    }
  })
  it('كل خطوة لها قاعدة ومرجع موجود', () => {
    const p = computeNutrition({ ...adult, goal: 'cut' }, now)
    for (const s of p.steps) { expect(s.rule).toBeTruthy(); expect(REFERENCES[s.refId], s.refId).toBeDefined() }
    for (const id of p.refIds) expect(REFERENCES[id], id).toBeDefined()
    expect(p.computedAt).toBe(now.toISOString())
  })
})

describe('حماية الناشئين', () => {
  const teen: NutritionInput = { birthDate: '2011-06-01', sex: 'male', heightCm: 170, weightKg: 60, activity: 'moderate', goal: 'maintain' }
  it('يستخدم EER وليس معادلة البالغين', () => {
    const p = computeNutrition(teen, now)
    expect(p.method).toBe('youth_eer'); expect(p.kcal).toBe(3140); expect(p.proteinG).toBe(51)
  })
  it('التنشيف أو الهدف لا يغيّر السعرات (لا عجز)', () => {
    const a = computeNutrition(teen, now)
    expect(computeNutrition({ ...teen, goal: 'cut' }, now).kcal).toBe(a.kcal)
    expect(computeNutrition({ ...teen, goal: 'muscle' }, now).kcal).toBe(a.kcal)
  })
  it('الدهون ضمن 25–35%', () => {
    const p = computeNutrition(teen, now)
    const pct = (p.fatG! * 9) / p.kcal!
    expect(pct).toBeGreaterThanOrEqual(0.25); expect(pct).toBeLessThanOrEqual(0.35)
  })
  it('وزن مرتفع للعمر → تحذير وإحالة وثقة منخفضة', () => {
    const p = computeNutrition({ ...teen, weightKg: 95 }, now)
    expect(p.confidence).toBe('low'); expect(p.warnings.join()).toContain('راجع')
  })
  it('دون 3 سنوات غير مدعوم', () => {
    expect(computeNutrition({ ...teen, birthDate: '2025-01-01' }, now).status).toBe('not_supported')
  })
})

describe('بيانات ناقصة', () => {
  it('بدون جنس أو وزن → يطلب البيانات ولا يخترع رقمًا', () => {
    const p = computeNutrition({ ...adult, sex: null, weightKg: null }, now)
    expect(p.status).toBe('needs_data'); expect(p.kcal).toBeNull(); expect(p.missing).toHaveLength(2)
  })
})

describe('منحنيات WHO (BMI حسب العمر)', () => {
  it('عند 19 سنة: +1SD ≈ 25 و+2SD ≈ 30 (تصميم المرجع)', () => {
    const l = lmsAt('male', 228)!
    expect(zFromLms(25.4, l)).toBeCloseTo(1, 1)
    expect(zFromLms(29.7, l)).toBeCloseTo(2, 1)
  })
  it('القيمة الوسيطة z = 0', () => {
    const l = lmsAt('female', 150)!
    expect(zFromLms(l.M, l)).toBeCloseTo(0, 5)
  })
  it('التصنيف حسب z', () => {
    expect(classifyZ(2.1)).toBe('obesity'); expect(classifyZ(1.5)).toBe('overweight'); expect(classifyZ(0)).toBe('normal')
    expect(classifyZ(-2.5)).toBe('thinness'); expect(classifyZ(-3.2)).toBe('severe_thinness')
  })
  it('خارج 5–19 سنة → غير متاح', () => {
    expect(lmsAt('male', 50)).toBeNull(); expect(lmsAt('male', 240)).toBeNull()
    expect(assessBmiForAge({ weightKg: 18, heightCm: 105, birthDate: '2023-01-01', sex: 'male' }, now).result).toBeNull()
  })
  it('مراهق طبيعي', () => {
    const a = assessBmiForAge({ weightKg: 55, heightCm: 168, birthDate: '2011-06-01', sex: 'male' }, now)
    expect(a.result!.category).toBe('normal'); expect(a.result!.percentile).toBeGreaterThan(5)
  })
})

describe('مساعدات', () => {
  it('حساب المغذيات حسب الجرامات', () => {
    expect(macrosFor({ kcal: 165, p: 31, c: 0, f: 3.6 }, 150)).toEqual({ kcal: 248, p: 46.5, c: 0, f: 5.4 })
  })
  it('مراجعة الخطة عند تغيّر الوزن ≥2 كجم أو بعد 28 يومًا', () => {
    expect(needsReview(80, now.toISOString(), 77.5, now)).toContain('2.5')
    expect(needsReview(80, now.toISOString(), 79, now)).toBeNull()
    expect(needsReview(80, '2026-11-01T00:00:00Z', 80, now)).toContain('4 أسابيع')
  })
})
