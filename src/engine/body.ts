// محرك تقييم الجسم — منفصل عن الواجهة، قابل للاختبار.
// كل نتيجة تُرجع: المدخلات، القاعدة، المرجع، النتيجة، حدود الثقة، التحذيرات، تاريخ الحساب.

export type Sex = 'male' | 'female'

export interface Age {
  years: number
  months: number // إجمالي الأشهر
}

export type AgeGroup = 'child' | 'adolescent' | 'adult'

export interface Assessment<T> {
  key: string
  label: string
  inputs: Record<string, number | string | null>
  rule: string
  referenceId: string | null
  result: T | null
  confidence: 'high' | 'moderate' | 'low' | 'not_applicable'
  limitations: string[]
  warnings: string[]
  computedAt: string
}

export function ageAt(birthDate: string, at: Date = new Date()): Age {
  const b = new Date(birthDate + 'T00:00:00')
  if (Number.isNaN(b.getTime())) throw new Error('تاريخ ميلاد غير صالح')
  let months = (at.getFullYear() - b.getFullYear()) * 12 + (at.getMonth() - b.getMonth())
  if (at.getDate() < b.getDate()) months -= 1
  if (months < 0) throw new Error('تاريخ الميلاد في المستقبل')
  return { years: Math.floor(months / 12), months }
}

export function ageGroup(age: Age): AgeGroup {
  if (age.years >= 18) return 'adult'
  if (age.years >= 10) return 'adolescent'
  return 'child'
}

export function bmi(weightKg: number, heightCm: number): number {
  if (!(weightKg > 0) || !(heightCm > 0)) throw new Error('قيم غير صالحة')
  const m = heightCm / 100
  return Math.round((weightKg / (m * m)) * 10) / 10
}

export type AdultBmiClass = 'underweight' | 'normal' | 'overweight' | 'obesity'

export function classifyAdultBmi(v: number): AdultBmiClass {
  if (v < 18.5) return 'underweight'
  if (v < 25) return 'normal'
  if (v < 30) return 'overweight'
  return 'obesity'
}

export const BMI_CLASS_AR: Record<AdultBmiClass, string> = {
  underweight: 'أقل من النطاق الطبيعي',
  normal: 'ضمن النطاق الطبيعي',
  overweight: 'أعلى من النطاق الطبيعي',
  obesity: 'أعلى بكثير من النطاق الطبيعي',
}

export interface BmiResult {
  value: number
  category: AdultBmiClass | null
  categoryLabel: string
}

export function assessBmi(
  input: { weightKg: number; heightCm: number; birthDate: string; sex: Sex | null },
  now: Date = new Date(),
): Assessment<BmiResult> {
  const age = ageAt(input.birthDate, now)
  const group = ageGroup(age)
  const value = bmi(input.weightKg, input.heightCm)
  const base = {
    key: 'bmi',
    label: 'مؤشر كتلة الجسم (BMI)',
    inputs: {
      weightKg: input.weightKg,
      heightCm: input.heightCm,
      ageYears: age.years,
      sex: input.sex,
    },
    rule: 'BMI = الوزن ÷ (الطول بالمتر)²',
    computedAt: now.toISOString(),
  }

  if (group !== 'adult') {
    // حماية: لا تُطبَّق تصنيفات البالغين على من هم دون 18
    return {
      ...base,
      referenceId: 'who_growth_5_19',
      result: { value, category: null, categoryLabel: 'يحتاج تقييمًا حسب العمر والجنس' },
      confidence: 'not_applicable',
      limitations: [
        'تصنيفات البالغين لا تنطبق على من هم دون 18 سنة.',
        'التقييم الصحيح يكون بمنحنيات النمو لمنظمة الصحة العالمية حسب العمر والجنس.',
      ],
      warnings: [
        'جسمك ما زال في مرحلة نمو؛ لا يضع التطبيق هدف خسارة وزن تلقائيًا. للتقييم الدقيق راجع طبيب أطفال أو أخصائي تغذية.',
      ],
    }
  }

  const category = classifyAdultBmi(value)
  const warnings: string[] = []
  if (category === 'underweight')
    warnings.push('القيمة أقل من النطاق الطبيعي. يُنصح بمراجعة مختص قبل أي برنامج لخسارة الوزن.')
  if (category === 'obesity')
    warnings.push('يُنصح بمراجعة طبيب لتقييم شامل قبل بدء برنامج مكثف.')
  if (age.years < 20)
    warnings.push('عمرك قريب من حدود مرجع النمو (حتى 19 سنة)؛ فسّر النتيجة بحذر.')

  return {
    ...base,
    referenceId: 'who_bmi_adult',
    result: { value, category, categoryLabel: BMI_CLASS_AR[category] },
    confidence: 'moderate',
    limitations: [
      'لا يميّز بين الدهون والعضلات — الرياضيون ذوو الكتلة العضلية العالية قد يظهرون أعلى من الطبيعي.',
      'ليس تشخيصًا طبيًا ولا يقدّر نسبة الدهون.',
    ],
    warnings,
  }
}

export function assessWaistToHeight(
  input: { waistCm: number | null; heightCm: number; birthDate: string },
  now: Date = new Date(),
): Assessment<{ value: number; elevated: boolean }> {
  const age = ageAt(input.birthDate, now)
  const base = {
    key: 'whtr',
    label: 'نسبة الخصر إلى الطول',
    inputs: { waistCm: input.waistCm, heightCm: input.heightCm, ageYears: age.years },
    rule: 'الخصر (سم) ÷ الطول (سم)',
    referenceId: 'ashwell_whtr_2012',
    computedAt: now.toISOString(),
  }
  if (input.waistCm == null) {
    return {
      ...base,
      result: null,
      confidence: 'not_applicable',
      limitations: ['أضف قياس الخصر لحساب هذا المؤشر.'],
      warnings: [],
    }
  }
  if (ageGroup(age) !== 'adult') {
    return {
      ...base,
      result: null,
      confidence: 'not_applicable',
      limitations: ['المرجع المعتمد لهذه القيمة للبالغين فقط.'],
      warnings: [],
    }
  }
  const value = Math.round((input.waistCm / input.heightCm) * 100) / 100
  const elevated = value >= 0.5
  return {
    ...base,
    result: { value, elevated },
    confidence: 'moderate',
    limitations: ['يعتمد على دقة قياس الخصر (عند مستوى السرة تقريبًا، بعد الزفير).'],
    warnings: elevated ? ['القيمة 0.5 أو أكثر تشير لارتفاع خطر توزيع الدهون حول البطن.'] : [],
  }
}

// نسبة التقدم نحو وزن مستهدف (إن وُجد) — 0..1
export function weightGoalProgress(start: number, current: number, target: number): number | null {
  if (![start, current, target].every((n) => Number.isFinite(n) && n > 0)) return null
  if (start === target) return current === target ? 1 : 0
  const p = (start - current) / (start - target)
  return Math.max(0, Math.min(1, Math.round(p * 1000) / 1000))
}

// التحقق من المدخلات
export interface ProfileInput {
  name: string
  birthDate: string
  heightCm: number
}

export function validateProfile(p: ProfileInput, now: Date = new Date()): string[] {
  const errs: string[] = []
  if (!p.name.trim()) errs.push('الاسم مطلوب')
  try {
    const a = ageAt(p.birthDate, now)
    if (a.years < 8) errs.push('التطبيق مخصص لمن عمرهم 8 سنوات فأكثر')
    if (a.years > 100) errs.push('تحقق من تاريخ الميلاد')
  } catch (e) {
    errs.push((e as Error).message)
  }
  if (!(p.heightCm >= 100 && p.heightCm <= 250)) errs.push('الطول يجب أن يكون بين 100 و250 سم')
  return errs
}

export function validateWeight(w: number): string | null {
  if (!(w >= 20 && w <= 350)) return 'الوزن يجب أن يكون بين 20 و350 كجم'
  return null
}

export function validateCircumference(v: number | null, label: string): string | null {
  if (v == null) return null
  if (!(v >= 10 && v <= 250)) return `${label}: قيمة غير منطقية`
  return null
}

export function daysBetween(a: string, b: Date): number {
  const d = new Date(a + 'T00:00:00')
  const t = new Date(b.getFullYear(), b.getMonth(), b.getDate())
  return Math.round((t.getTime() - d.getTime()) / 86400000)
}
