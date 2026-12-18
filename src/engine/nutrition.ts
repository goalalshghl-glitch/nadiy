// محرك التغذية — قواعد حسابية مرتبطة بمراجع. لا أرقام تُخترع: كل خطوة تسجّل المعادلة والمرجع.
import { ageAt, ageGroup, bmi, classifyAdultBmi, type Sex } from './body'
import { assessBmiForAge } from './growth'
import type { GoalType } from './goals'

export type Activity = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active'

export interface NutritionInput {
  birthDate: string
  sex: Sex | null
  heightCm: number
  weightKg: number | null
  activity: Activity
  goal: GoalType | null
}

export interface Step { label: string; value: string; rule: string; refId: string }

export interface NutritionPlan {
  status: 'ok' | 'needs_data' | 'not_supported'
  method: 'adult_mifflin_pal' | 'youth_eer' | null
  kcal: number | null
  proteinG: number | null
  fatG: number | null
  carbG: number | null
  ranges: { proteinG: [number, number]; fatPct: [number, number]; carbPct: [number, number] } | null
  expectedWeeklyChangeKg: [number, number] | null
  inputs: Record<string, string | number | null>
  steps: Step[]
  refIds: string[]
  confidence: 'moderate' | 'low' | 'not_applicable'
  warnings: string[]
  limitations: string[]
  missing: string[]
  computedAt: string
}

// PAL ضمن فئات IOM 2005 (قيمة وسطية لكل فئة)
export const ADULT_PAL: Record<Activity, number> = { sedentary: 1.25, light: 1.45, moderate: 1.6, active: 1.75, very_active: 1.95 }
// معاملات PA في معادلات EER للأطفال (IOM 2005): خامل، قليل النشاط، نشيط، نشيط جدًا
const YOUTH_PA_CAT: Record<Activity, 0 | 1 | 2 | 3> = { sedentary: 0, light: 1, moderate: 2, active: 2, very_active: 3 }
const PA_BOY = [1.0, 1.13, 1.26, 1.42]
const PA_GIRL = [1.0, 1.16, 1.31, 1.56]

export const KCAL_PER_KG = 7700
const r = (v: number, s = 1) => Math.round(v / s) * s

export function mifflin(sex: Sex, w: number, hCm: number, age: number) {
  return 10 * w + 6.25 * hCm - 5 * age + (sex === 'male' ? 5 : -161)
}

export function youthEER(sex: Sex, ageYears: number, w: number, hCm: number, activity: Activity) {
  const pa = (sex === 'male' ? PA_BOY : PA_GIRL)[YOUTH_PA_CAT[activity]]
  const m = hCm / 100
  const dep = ageYears <= 8 ? 20 : 25
  return sex === 'male'
    ? 88.5 - 61.9 * ageYears + pa * (26.7 * w + 903 * m) + dep
    : 135.3 - 30.8 * ageYears + pa * (10.0 * w + 934 * m) + dep
}

export function computeNutrition(i: NutritionInput, now = new Date()): NutritionPlan {
  const age = ageAt(i.birthDate, now)
  const group = ageGroup(age)
  const plan: NutritionPlan = {
    status: 'ok', method: null, kcal: null, proteinG: null, fatG: null, carbG: null, ranges: null, expectedWeeklyChangeKg: null,
    inputs: { 'العمر': age.years, 'الجنس': i.sex === 'male' ? 'ذكر' : i.sex === 'female' ? 'أنثى' : null, 'الطول (سم)': i.heightCm, 'الوزن (كجم)': i.weightKg, 'النشاط': i.activity, 'الهدف': i.goal },
    steps: [], refIds: [], confidence: 'moderate', warnings: [], limitations: [], missing: [], computedAt: now.toISOString(),
  }
  if (!i.weightKg) plan.missing.push('سجّل وزنك الحالي')
  if (!i.sex) plan.missing.push('حدد الجنس في ملفك (المعادلات تختلف حسبه)')
  if (plan.missing.length) return { ...plan, status: 'needs_data', confidence: 'not_applicable' }
  const w = i.weightKg!, sex = i.sex!

  if (age.years < 3) return { ...plan, status: 'not_supported', confidence: 'not_applicable', warnings: ['التطبيق لا يحسب احتياجات من هم دون 3 سنوات. راجع طبيب الأطفال.'] }

  // ---------- دون 18: EER للنمو، بلا عجز ----------
  if (group !== 'adult') {
    const eer = youthEER(sex, age.years, w, i.heightCm, i.activity)
    const kcal = r(eer, 10)
    const rda = age.years <= 13 ? 0.95 : 0.85
    const protein = Math.max(r(rda * w), 1)
    const fat = r((kcal * 0.3) / 9)
    const carb = r((kcal - protein * 4 - fat * 9) / 4)
    plan.method = 'youth_eer'
    plan.refIds = ['iom_dri_energy_2005', 'who_growth_5_19']
    plan.steps = [
      { label: 'الطاقة المقدرة للنمو (EER)', value: `${kcal} سعرة`, rule: `معادلة IOM للأعمار ${age.years <= 8 ? '3–8' : '9–18'} حسب الجنس والعمر والوزن والطول ومعامل النشاط`, refId: 'iom_dri_energy_2005' },
      { label: 'البروتين (الحد الموصى به RDA)', value: `${protein} جم`, rule: `${rda} جم × الوزن`, refId: 'iom_dri_energy_2005' },
      { label: 'الدهون', value: `${fat} جم (30%)`, rule: 'منتصف النطاق 25–35% من الطاقة', refId: 'iom_dri_energy_2005' },
      { label: 'الكربوهيدرات', value: `${carb} جم`, rule: 'الباقي من الطاقة (المرجع 45–65%)', refId: 'iom_dri_energy_2005' },
    ]
    Object.assign(plan, { kcal, proteinG: protein, fatG: fat, carbG: carb, ranges: { proteinG: [protein, r((kcal * 0.3) / 4)], fatPct: [25, 35], carbPct: [45, 65] } })
    plan.warnings.push('جسمك في مرحلة نمو: الخطة لا تتضمن عجزًا في السعرات أو تنشيفًا، مهما كان الهدف.')
    if (i.goal === 'muscle') plan.warnings.push('بناء العضلات في عمرك يعتمد على التمرين المنتظم وطاقة كافية — لا نضيف فائضًا محسوبًا.')
    if (age.years >= 5) {
      const g = assessBmiForAge({ weightKg: w, heightCm: i.heightCm, birthDate: i.birthDate, sex }, now)
      if (g.result) plan.inputs['BMI حسب العمر (z)'] = g.result.z
      if (g.result && g.result.category !== 'normal') {
        plan.warnings.push(...g.warnings)
        plan.confidence = 'low'
        plan.limitations.push('معادلات EER مبنية على وزن صحي؛ قد تبالغ أو تقلل عند وجود زيادة أو نقص وزن.')
      }
    }
    plan.limitations.push('الاحتياج الفعلي يختلف حسب النمو والنشاط؛ تابع الطول والوزن مع مختص عند أي قلق.')
    return plan
  }

  // ---------- البالغون ----------
  const bmr = mifflin(sex, w, i.heightCm, age.years)
  const pal = ADULT_PAL[i.activity]
  const tdee = bmr * pal
  plan.method = 'adult_mifflin_pal'
  plan.refIds = ['mifflin_1990', 'iom_dri_energy_2005']
  plan.steps.push(
    { label: 'الطاقة أثناء الراحة (BMR)', value: `${r(bmr)} سعرة`, rule: sex === 'male' ? '10×الوزن + 6.25×الطول − 5×العمر + 5' : '10×الوزن + 6.25×الطول − 5×العمر − 161', refId: 'mifflin_1990' },
    { label: 'الصرف اليومي (TDEE)', value: `${r(tdee)} سعرة`, rule: `BMR × معامل النشاط ${pal} (ضمن فئات PAL)`, refId: 'iom_dri_energy_2005' },
  )

  let kcal = tdee
  const goal = i.goal ?? 'maintain'
  const cls = classifyAdultBmi(bmi(w, i.heightCm))
  if (goal === 'cut') {
    if (cls === 'underweight') {
      plan.warnings.push('وزنك أقل من النطاق الطبيعي؛ لا يحسب التطبيق عجزًا. نعرض احتياج المحافظة، ويُنصح بمراجعة مختص.')
    } else {
      const deficit = Math.min((0.005 * w * KCAL_PER_KG) / 7, tdee * 0.25)
      const floor = Math.max(bmr, sex === 'male' ? 1500 : 1200)
      kcal = Math.max(tdee - deficit, floor)
      const wk = ((tdee - kcal) * 7) / KCAL_PER_KG
      plan.expectedWeeklyChangeKg = [-Math.round(wk * 100) / 100, -Math.round(wk * 50) / 100]
      plan.steps.push({ label: 'عجز التنشيف', value: `−${r(tdee - kcal)} سعرة`, rule: `مستهدف ~0.5% من الوزن أسبوعيًا (${r(0.005 * w, 0.1)} كجم) × 7700 ÷ 7، بحد أقصى 25% من الصرف، ولا يقل المجموع عن BMR أو ${sex === 'male' ? 1500 : 1200}`, refId: 'helms_cut_2014' })
      plan.refIds.push('helms_cut_2014', 'hall_energy_2008')
      if (kcal === floor) plan.warnings.push('وصل العجز للحد الأدنى الآمن في التطبيق؛ لن نقترح سعرات أقل.')
    }
  } else if (goal === 'muscle') {
    const surplus = (0.0035 * w * KCAL_PER_KG) / 7
    kcal = tdee + surplus
    plan.expectedWeeklyChangeKg = [Math.round(0.0025 * w * 100) / 100, Math.round(0.005 * w * 100) / 100]
    plan.steps.push({ label: 'فائض بناء العضلات', value: `+${r(surplus)} سعرة`, rule: 'مستهدف ~0.35% من الوزن أسبوعيًا (ضمن 0.25–0.5%) × 7700 ÷ 7', refId: 'iraki_bulk_2019' })
    plan.refIds.push('iraki_bulk_2019', 'hall_energy_2008')
  } else {
    plan.expectedWeeklyChangeKg = [0, 0]
    plan.steps.push({ label: goal === 'recomp' ? 'تحسين تركيب الجسم' : 'المحافظة', value: 'بدون فائض أو عجز', rule: 'السعرات = الصرف اليومي', refId: 'iom_dri_energy_2005' })
  }
  kcal = r(kcal, 10)

  // البروتين (ISSN 1.4–2.0 جم/كجم) بحد أعلى 35% من الطاقة (AMDR)
  const perKg = goal === 'cut' ? 2.0 : goal === 'recomp' ? 1.8 : goal === 'muscle' ? 1.6 : 1.4
  let protein = r(perKg * w)
  const capP = r((kcal * 0.35) / 4)
  if (protein > capP) { protein = capP; plan.warnings.push('خُفّض البروتين ليبقى ضمن 35% من الطاقة (الحد الأعلى في المرجع).') }
  plan.steps.push({ label: 'البروتين', value: `${protein} جم`, rule: `${perKg} جم × الوزن (نطاق ISSN 1.4–2.0)`, refId: goal === 'muscle' ? 'morton_protein_2018' : 'issn_protein_2017' })
  plan.refIds.push('issn_protein_2017'); if (goal === 'muscle') plan.refIds.push('morton_protein_2018')

  const fatPct = goal === 'cut' ? 0.25 : 0.3
  const fat = r((kcal * fatPct) / 9)
  const carb = Math.max(0, r((kcal - protein * 4 - fat * 9) / 4))
  plan.steps.push(
    { label: 'الدهون', value: `${fat} جم (${fatPct * 100}%)`, rule: 'ضمن النطاق 20–35% من الطاقة', refId: 'iom_dri_energy_2005' },
    { label: 'الكربوهيدرات', value: `${carb} جم`, rule: 'الباقي من الطاقة', refId: 'iom_dri_energy_2005' },
  )
  const carbPct = (carb * 4) / kcal
  if (carbPct < 0.45) plan.limitations.push(`الكربوهيدرات ${Math.round(carbPct * 100)}% من الطاقة — أقل من النطاق العام 45–65% بسبب البروتين الأعلى للرياضيين. هذا شائع في التنشيف لكن لا تبالغ في تقليلها.`)
  if (cls === 'obesity') plan.warnings.push('مع مؤشر كتلة جسم مرتفع، يُنصح بتقييم طبي؛ وقد تكون حسابات البروتين حسب الوزن الكلي أعلى من الحاجة.')
  plan.limitations.push('معادلة Mifflin تقديرية (قد تخطئ ±10% أو أكثر للفرد). الحَكَم هو تغيّر وزنك الفعلي خلال 2–4 أسابيع.', 'قاعدة 7700 سعرة/كجم تقريبية وتقل دقتها مع الوقت.')
  Object.assign(plan, { kcal, proteinG: protein, fatG: fat, carbG: carb, ranges: { proteinG: [r(1.4 * w), Math.min(r(2.0 * w), capP)], fatPct: [20, 35], carbPct: [45, 65] } })
  plan.refIds = [...new Set(plan.refIds)]
  return plan
}

/** متى تُراجع الخطة: تغيّر الوزن ≥ 2 كجم عن وزن الحساب، أو مرور 28 يومًا */
export function needsReview(computedWeight: number, computedAt: string, currentWeight: number | null, now = new Date()): string | null {
  if (currentWeight != null && Math.abs(currentWeight - computedWeight) >= 2) return `تغيّر وزنك ${Math.abs(Math.round((currentWeight - computedWeight) * 10) / 10)} كجم منذ آخر حساب — أعد الحساب.`
  const days = (now.getTime() - new Date(computedAt).getTime()) / 86400000
  if (days >= 28) return 'مرّ 4 أسابيع على آخر حساب — راجع تقدمك وأعد الحساب.'
  return null
}

export function macrosFor(food: { kcal: number | null; p: number | null; c: number | null; f: number | null }, grams: number) {
  const k = grams / 100
  const v = (x: number | null) => (x == null ? 0 : Math.round(x * k * 10) / 10)
  return { kcal: Math.round((food.kcal ?? 0) * k), p: v(food.p), c: v(food.c), f: v(food.f) }
}
