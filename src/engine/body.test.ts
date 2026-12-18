import { describe, expect, it } from 'vitest'
import {
  ageAt, ageGroup, assessBmi, assessWaistToHeight, bmi, classifyAdultBmi,
  validateProfile, validateWeight, weightGoalProgress, daysBetween,
} from './body'
import { checkGoal } from './goals'
import { REFERENCES } from '../references/references'

const NOW = new Date('2026-12-18T12:00:00')

describe('ageAt', () => {
  it('يحسب العمر قبل وبعد يوم الميلاد', () => {
    expect(ageAt('2000-12-18', NOW).years).toBe(26)
    expect(ageAt('2000-12-19', NOW).years).toBe(25)
  })
  it('يرفض تاريخًا مستقبليًا أو غير صالح', () => {
    expect(() => ageAt('2030-01-01', NOW)).toThrow()
    expect(() => ageAt('abc', NOW)).toThrow()
  })
  it('الفئات العمرية', () => {
    expect(ageGroup({ years: 9, months: 108 })).toBe('child')
    expect(ageGroup({ years: 15, months: 180 })).toBe('adolescent')
    expect(ageGroup({ years: 18, months: 216 })).toBe('adult')
  })
})

describe('BMI', () => {
  it('المعادلة', () => {
    expect(bmi(70, 175)).toBe(22.9)
    expect(bmi(100, 180)).toBe(30.9)
  })
  it('حدود تصنيف البالغين', () => {
    expect(classifyAdultBmi(18.4)).toBe('underweight')
    expect(classifyAdultBmi(18.5)).toBe('normal')
    expect(classifyAdultBmi(24.9)).toBe('normal')
    expect(classifyAdultBmi(25)).toBe('overweight')
    expect(classifyAdultBmi(30)).toBe('obesity')
  })
  it('يرفض القيم غير الصالحة', () => {
    expect(() => bmi(0, 170)).toThrow()
    expect(() => bmi(70, -1)).toThrow()
  })
  it('بالغ: يصنّف ويسجّل المرجع والمدخلات', () => {
    const a = assessBmi({ weightKg: 70, heightCm: 175, birthDate: '1995-01-01', sex: 'male' }, NOW)
    expect(a.result?.category).toBe('normal')
    expect(a.referenceId).toBe('who_bmi_adult')
    expect(a.inputs.ageYears).toBe(31)
    expect(a.limitations.length).toBeGreaterThan(0)
    expect(a.computedAt).toBe(NOW.toISOString())
  })
  it('حماية المراهق: لا يُطبَّق تصنيف البالغين حتى لو الرقم ≥ 25', () => {
    const a = assessBmi({ weightKg: 80, heightCm: 165, birthDate: '2011-03-01', sex: 'male' }, NOW)
    expect(a.result?.value).toBeGreaterThan(25)
    expect(a.result?.category).toBeNull()
    expect(a.referenceId).toBe('who_growth_5_19')
    expect(a.confidence).toBe('not_applicable')
    expect(a.warnings.join(' ')).toMatch(/مختص|طبيب/)
  })
  it('بالغ عمره 18-19: تحذير حدود المرجع', () => {
    const a = assessBmi({ weightKg: 60, heightCm: 170, birthDate: '2008-01-01', sex: 'female' }, NOW)
    expect(a.result?.category).toBe('normal')
    expect(a.warnings.join(' ')).toMatch(/19/)
  })
  it('نقص الوزن عند البالغ يعطي إحالة', () => {
    const a = assessBmi({ weightKg: 48, heightCm: 175, birthDate: '1995-01-01', sex: 'male' }, NOW)
    expect(a.result?.category).toBe('underweight')
    expect(a.warnings.length).toBeGreaterThan(0)
  })
})

describe('نسبة الخصر للطول', () => {
  it('تحسب وتحدد الارتفاع عند 0.5', () => {
    const a = assessWaistToHeight({ waistCm: 90, heightCm: 180, birthDate: '1990-01-01' }, NOW)
    expect(a.result).toEqual({ value: 0.5, elevated: true })
    const b = assessWaistToHeight({ waistCm: 80, heightCm: 180, birthDate: '1990-01-01' }, NOW)
    expect(b.result?.elevated).toBe(false)
  })
  it('لا تُحسب بدون قياس خصر أو لمن دون 18', () => {
    expect(assessWaistToHeight({ waistCm: null, heightCm: 180, birthDate: '1990-01-01' }, NOW).result).toBeNull()
    expect(assessWaistToHeight({ waistCm: 70, heightCm: 160, birthDate: '2012-01-01' }, NOW).result).toBeNull()
  })
})

describe('تقدم الهدف', () => {
  it('خسارة وزن', () => {
    expect(weightGoalProgress(90, 85, 80)).toBe(0.5)
  })
  it('زيادة وزن', () => {
    expect(weightGoalProgress(60, 63, 66)).toBe(0.5)
  })
  it('يُقيَّد بين 0 و1', () => {
    expect(weightGoalProgress(90, 95, 80)).toBe(0)
    expect(weightGoalProgress(90, 75, 80)).toBe(1)
  })
  it('مدخلات ناقصة', () => {
    expect(weightGoalProgress(NaN, 80, 70)).toBeNull()
  })
})

describe('التحقق', () => {
  it('ملف صالح', () => {
    expect(validateProfile({ name: 'علي', birthDate: '2005-05-05', heightCm: 175 }, NOW)).toEqual([])
  })
  it('أخطاء', () => {
    const e = validateProfile({ name: ' ', birthDate: '2024-01-01', heightCm: 40 }, NOW)
    expect(e.length).toBe(3)
  })
  it('الوزن', () => {
    expect(validateWeight(70)).toBeNull()
    expect(validateWeight(5)).not.toBeNull()
  })
  it('الأيام بين تاريخين', () => {
    expect(daysBetween('2026-12-10', NOW)).toBe(8)
  })
})

describe('ملاءمة الهدف حسب العمر', () => {
  it('المراهق: التنشيف ممنوع ولا وزن مستهدف', () => {
    const c = checkGoal('cut', '2011-01-01', NOW)
    expect(c.allowed).toBe(false)
    expect(checkGoal('muscle', '2011-01-01', NOW).allowTargetWeight).toBe(false)
  })
  it('البالغ: التنشيف مسموح مع وزن مستهدف', () => {
    const c = checkGoal('cut', '1995-01-01', NOW)
    expect(c.allowed).toBe(true)
    expect(c.allowTargetWeight).toBe(true)
  })
})

describe('المراجع', () => {
  it('كل مرجع مكتمل الحقول ونطاقه العمري محدد', () => {
    for (const r of Object.values(REFERENCES)) {
      expect(r.url).toMatch(/^https:\/\//)
      expect(r.ageRange).toBeTruthy()
      expect(r.evidenceLimits).toBeTruthy()
      expect(r.extracted).toBeTruthy()
    }
  })
})
