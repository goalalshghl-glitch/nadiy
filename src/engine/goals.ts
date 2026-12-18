// قواعد ملاءمة الهدف حسب العمر — المرحلة 1: حماية أساسية.
// التفاصيل الكاملة (معدلات التقدم، الخطط) في المرحلتين 3 و4.
import { ageAt, ageGroup } from './body'

export type GoalType = 'muscle' | 'fitness' | 'maintain' | 'recomp' | 'cut'

export const GOAL_AR: Record<GoalType, string> = {
  muscle: 'بناء العضلات',
  fitness: 'تحسين اللياقة',
  maintain: 'المحافظة على الوزن',
  recomp: 'تحسين تركيب الجسم',
  cut: 'التنشيف',
}

export interface GoalCheck {
  allowed: boolean
  allowTargetWeight: boolean
  notes: string[]
}

export function checkGoal(goal: GoalType, birthDate: string, now: Date = new Date()): GoalCheck {
  const group = ageGroup(ageAt(birthDate, now))
  if (group !== 'adult') {
    if (goal === 'cut')
      return {
        allowed: false,
        allowTargetWeight: false,
        notes: [
          'التنشيف غير متاح لمن هم دون 18 سنة؛ الجسم يحتاج طاقة كافية للنمو.',
          'اختر تحسين اللياقة أو تحسين تركيب الجسم، وراجع مختصًا إن كان لديك قلق من وزنك.',
        ],
      }
    return {
      allowed: true,
      allowTargetWeight: false,
      notes: ['لا يُحدَّد وزن مستهدف لمن هم دون 18 سنة؛ نتابع الأداء والقياسات بدلًا منه.'],
    }
  }
  const notes: string[] = []
  if (goal === 'cut')
    notes.push('التنشيف مناسب عندما يكون صحيًا لك؛ ستُحسب الخطة الغذائية بحدود آمنة في المرحلة 3.')
  return { allowed: true, allowTargetWeight: true, notes }
}
