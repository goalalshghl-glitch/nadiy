// تقييم مؤشر كتلة الجسم حسب العمر (WHO 2007، 5–19 سنة) بطريقة LMS.
import { ageAt, bmi, type Assessment, type Sex } from './body'
import { BMI_LMS, BMI_LMS_START_MONTH } from './who-bmi-lms'

export type GrowthClass = 'severe_thinness' | 'thinness' | 'normal' | 'overweight' | 'obesity'
export const GROWTH_AR: Record<GrowthClass, string> = {
  severe_thinness: 'نحافة شديدة',
  thinness: 'نحافة',
  normal: 'ضمن النطاق الطبيعي لعمرك',
  overweight: 'أعلى من الطبيعي لعمرك',
  obesity: 'أعلى بكثير من الطبيعي لعمرك',
}

export function lmsAt(sex: Sex, months: number) {
  const t = BMI_LMS[sex]
  const i = Math.round(months) - BMI_LMS_START_MONTH
  if (i < 0 || i >= t.L.length) return null
  return { L: t.L[i], M: t.M[i], S: t.S[i] }
}

/** z = ((x/M)^L − 1) / (L·S) — مع تصحيح WHO للقيم خارج ±3 */
export function zFromLms(x: number, { L, M, S }: { L: number; M: number; S: number }): number {
  const z = (Math.pow(x / M, L) - 1) / (L * S)
  const sd = (k: number) => M * Math.pow(1 + L * S * k, 1 / L)
  if (z > 3) return 3 + (x - sd(3)) / (sd(3) - sd(2))
  if (z < -3) return -3 + (x - sd(-3)) / (sd(-2) - sd(-3))
  return z
}

export function classifyZ(z: number): GrowthClass {
  if (z > 2) return 'obesity'
  if (z > 1) return 'overweight'
  if (z < -3) return 'severe_thinness'
  if (z < -2) return 'thinness'
  return 'normal'
}

export interface GrowthResult { bmi: number; z: number; percentile: number; category: GrowthClass; label: string }

function normCdf(z: number) {
  // Abramowitz-Stegun 26.2.17
  const t = 1 / (1 + 0.2316419 * Math.abs(z))
  const d = 0.3989423 * Math.exp((-z * z) / 2)
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))))
  return z > 0 ? 1 - p : p
}

export function assessBmiForAge(input: { weightKg: number; heightCm: number; birthDate: string; sex: Sex | null }, now = new Date()): Assessment<GrowthResult> {
  const age = ageAt(input.birthDate, now)
  const value = bmi(input.weightKg, input.heightCm)
  const base = {
    key: 'bmi_for_age', label: 'مؤشر كتلة الجسم حسب العمر (WHO)',
    inputs: { weightKg: input.weightKg, heightCm: input.heightCm, ageMonths: age.months, sex: input.sex },
    rule: 'z = ((BMI ÷ M)^L − 1) ÷ (L × S) — قيم L,M,S من جداول WHO حسب العمر بالشهر والجنس',
    referenceId: 'who_growth_5_19', computedAt: now.toISOString(),
    limitations: ['أداة فحص وليست تشخيصًا. لا تميّز بين الدهون والعضلات.', 'تحتاج قياس طول ووزن دقيقين.'],
  }
  if (!input.sex) return { ...base, result: null, confidence: 'not_applicable', warnings: ['حدد الجنس في ملفك؛ منحنيات النمو مختلفة للأولاد والبنات.'] }
  const lms = lmsAt(input.sex, age.months)
  if (!lms) return { ...base, result: null, confidence: 'not_applicable', warnings: ['هذا المرجع يغطي 5–19 سنة فقط.'] }
  const z = Math.round(zFromLms(value, lms) * 100) / 100
  const category = classifyZ(z)
  const warnings: string[] = []
  if (category !== 'normal')
    warnings.push('النتيجة خارج النطاق المعتاد لعمرك. لا يضع التطبيق خطة لتغيير الوزن؛ راجع طبيب أطفال أو أخصائي تغذية لتقييم مناسب.')
  return { ...base, result: { bmi: value, z, percentile: Math.round(normCdf(z) * 1000) / 10, category, label: GROWTH_AR[category] }, confidence: 'moderate', warnings }
}
