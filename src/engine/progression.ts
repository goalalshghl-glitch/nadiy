// اقتراح زيادة الحمل (Double progression) — يعتمد على الأداء الفعلي لا على عدد الأيام.
// ACSM 2009: زيادة 2–10% عندما يتجاوز المتدرب التكرارات المستهدفة. NSCA 2009 للناشئين: 5–10% بعد إتقان الأداء.
import type { AgeGroup } from './body'
import type { Exercise } from '../workouts/library'
import type { Experience } from './training'

export type Effort = 'easy' | 'ok' | 'hard' | 'very_hard'

export interface LoggedSet {
  weightKg: number | null
  reps: number | null // للتمارين الزمنية: الثواني
}

export interface PastSession {
  sets: LoggedSet[]
  effort: Effort | null
  pain: boolean
}

export interface ProgressionInput {
  exercise: Exercise
  target: { sets: number; repsMin: number; repsMax: number }
  history: PastSession[] // الأحدث أولًا
  ageGroup: AgeGroup
  experience: Experience
}

export type Action = 'start' | 'increase' | 'hold' | 'decrease' | 'more_reps' | 'more_time'

export interface Suggestion {
  action: Action
  weightKg: number | null
  reps: [number, number]
  reason: string
  refId: string
  inputs: Record<string, string | number | null>
  computedAt: string
}

export function loadStep(e: Exercise): number {
  if (e.equipment.includes('barbell')) return 2.5
  if (e.equipment.includes('kettlebell')) return 4
  if (e.equipment.includes('dumbbell')) return 2
  return 2.5 // أجهزة وكيبل
}

const roundTo = (v: number, step: number) => Math.round(v / step) * step
const r1 = (v: number) => Math.round(v * 10) / 10

/** الوزن العامل = الأكثر تكرارًا بين المجموعات (عند التساوي الأثقل) */
export function workingWeight(sets: LoggedSet[]): number | null {
  const ws = sets.map((s) => s.weightKg).filter((w): w is number => w != null && w > 0)
  if (!ws.length) return null
  const freq = new Map<number, number>()
  for (const w of ws) freq.set(w, (freq.get(w) ?? 0) + 1)
  return [...freq.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0]
}

export function suggest(i: ProgressionInput, now = new Date()): Suggestion {
  const youth = i.ageGroup !== 'adult'
  const refId = youth ? 'faigenbaum_youth_2009' : 'acsm_progression_2009'
  const { repsMin, repsMax, sets: plannedSets } = i.target
  const last = i.history[0]
  const base = { refId, computedAt: now.toISOString() }
  const inputs: Suggestion['inputs'] = {
    'المستهدف': `${plannedSets} × ${repsMin}–${repsMax}`,
    'الجلسات المحللة': Math.min(i.history.length, 2),
    'الفئة': youth ? 'دون 18' : 'بالغ',
  }

  if (!last || last.sets.length === 0) {
    return {
      ...base, action: 'start', weightKg: null, reps: [repsMin, repsMax], inputs,
      reason: youth
        ? 'أول مرة: ابدأ بوزن خفيف تتقن معه الأداء وتكمل كل التكرارات براحة.'
        : 'أول مرة: اختر وزنًا تكمل به التكرارات المستهدفة ويبقى لديك تكراران تقريبًا قبل الفشل.',
    }
  }

  const reps = last.sets.map((s) => s.reps ?? 0)
  const done = last.sets.length
  const allTop = done >= plannedSets && reps.every((r) => r >= repsMax)
  const belowMin = reps.filter((r) => r < repsMin).length
  const w = workingWeight(last.sets)
  inputs['آخر أداء'] = last.sets.map((s) => (s.weightKg ? `${s.weightKg}×${s.reps}` : `${s.reps}`)).join('، ')
  inputs['آخر صعوبة'] = last.effort ?? '—'

  // حواجز السلامة: الألم أو الإجهاد الشديد يمنعان الزيادة
  if (last.pain)
    return { ...base, action: 'hold', weightKg: w, reps: [repsMin, repsMax], inputs, reason: 'سجّلت ألمًا في الجلسة السابقة: لا زيادة. خفّف أو استبدل التمرين، وإن تكرر الألم راجع مختصًا.' }
  if (last.effort === 'very_hard')
    return { ...base, action: 'hold', weightKg: w, reps: [repsMin, repsMax], inputs, reason: 'الجلسة السابقة كانت صعبة جدًا: ثبّت الحمل حتى يتحسن التعافي.' }

  // تمارين زمنية
  if (i.exercise.measure === 'time') {
    if (allTop) return { ...base, action: 'more_time', weightKg: null, reps: [repsMax, repsMax + 10], inputs, reason: 'أكملت الوقت المستهدف في كل المجموعات: زِد 5–10 ثوانٍ.' }
    return { ...base, action: 'hold', weightKg: null, reps: [repsMin, repsMax], inputs, reason: 'استمر حتى تكمل الحد الأعلى للوقت في كل المجموعات.' }
  }

  // بدون وزن إضافي
  if (!i.exercise.loaded || w == null) {
    if (allTop) return { ...base, action: 'more_reps', weightKg: null, reps: [repsMax, repsMax + 3], inputs, reason: 'أكملت الحد الأعلى في كل المجموعات: زِد التكرارات أو انتقل لنسخة أصعب.' }
    return { ...base, action: 'hold', weightKg: null, reps: [repsMin, repsMax], inputs, reason: 'استمر حتى تصل للحد الأعلى من التكرارات في كل المجموعات.' }
  }

  if (allTop) {
    const step = loadStep(i.exercise)
    const pct = youth ? 0.05 : i.exercise.compound && i.exercise.group === 'legs' ? 0.05 : 0.025
    const inc = Math.max(step, roundTo(w * pct, step))
    inputs['الزيادة'] = `${r1((inc / w) * 100)}%`
    if (inc / w > 0.1) {
      // أصغر زيادة ممكنة تتجاوز 10%
      if (youth || i.experience === 'beginner')
        return { ...base, action: 'more_reps', weightKg: w, reps: [repsMax, repsMax + 2], inputs, reason: `أصغر زيادة متاحة (${step} كجم) أكثر من 10% من وزنك الحالي: زِد تكرارين أولًا قبل رفع الوزن.` }
      return { ...base, action: 'increase', weightKg: r1(w + step), reps: [repsMin, repsMin + 2], inputs, reason: `أكملت كل المجموعات بالحد الأعلى. الزيادة الممكنة (${step} كجم) كبيرة نسبيًا، فابدأ من ${repsMin} تكرارات.` }
    }
    return { ...base, action: 'increase', weightKg: r1(w + inc), reps: [repsMin, repsMax], inputs, reason: `أكملت ${plannedSets} مجموعات بـ ${repsMax} تكرارات أو أكثر: زِد الوزن ${r1(inc)} كجم.` }
  }

  if (belowMin * 2 >= done) {
    const prev = i.history[1]
    const prevBelow = prev && prev.sets.filter((s) => (s.reps ?? 0) < repsMin).length * 2 >= prev.sets.length
    if (prevBelow) {
      const nw = Math.max(0, roundTo(w * 0.9, loadStep(i.exercise)))
      return { ...base, action: 'decrease', weightKg: r1(nw), reps: [repsMin, repsMax], inputs, reason: 'لم تصل للحد الأدنى من التكرارات في جلستين متتاليتين: خفّف الوزن 10% تقريبًا.' }
    }
    return { ...base, action: 'hold', weightKg: w, reps: [repsMin, repsMax], inputs, reason: 'لم تصل للحد الأدنى في أغلب المجموعات: ثبّت الوزن وحاول مرة أخرى.' }
  }

  return { ...base, action: 'hold', weightKg: w, reps: [repsMin, repsMax], inputs, reason: `ثبّت الوزن وحاول زيادة تكرار واحد حتى تصل إلى ${repsMax} في كل المجموعات.` }
}

export const ACTION_AR: Record<Action, string> = {
  start: 'بداية',
  increase: 'زِد الوزن',
  hold: 'ثبّت',
  decrease: 'خفّف',
  more_reps: 'زِد التكرارات',
  more_time: 'زِد الوقت',
}
