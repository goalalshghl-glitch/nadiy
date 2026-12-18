import type { Activity, Experience, GymType } from '../db/db'

export const EXPERIENCE_AR: Record<Experience, string> = {
  beginner: 'مبتدئ',
  intermediate: 'متوسط',
  advanced: 'متقدم',
}
export const ACTIVITY_AR: Record<Activity, string> = {
  sedentary: 'قليل الحركة',
  light: 'خفيف',
  moderate: 'متوسط',
  active: 'نشيط',
  very_active: 'نشيط جدًا',
}
export const ACTIVITY_HINT: Record<Activity, string> = {
  sedentary: 'عمل مكتبي ومشي قليل',
  light: 'مشي خفيف معظم الأيام',
  moderate: 'حركة متكررة خلال اليوم',
  active: 'عمل بدني أو مشي كثير',
  very_active: 'عمل بدني شاق يوميًا',
}
export const GYM_AR: Record<GymType, string> = {
  full_gym: 'نادي متكامل',
  home_basic: 'أدوات منزلية',
  bodyweight: 'وزن الجسم فقط',
}
export const EQUIPMENT = ['دمبلز', 'بار وأوزان', 'أجهزة كيبل', 'أجهزة موجهة', 'بنش', 'عقلة', 'أحبال مقاومة', 'كيتلبل', 'سير جري', 'دراجة ثابتة']

export function fmtDate(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' })
}

export function relDays(n: number) {
  if (n <= 0) return 'اليوم'
  if (n === 1) return 'أمس'
  if (n === 2) return 'قبل يومين'
  if (n <= 10) return `قبل ${n} أيام`
  return `قبل ${n} يومًا`
}
