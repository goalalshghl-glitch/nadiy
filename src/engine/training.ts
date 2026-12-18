// محرك التدريب: الوصفة (مجموعات/تكرارات/راحة) وتوليد الجدول والحجم الأسبوعي.
// منفصل عن الواجهة وقابل للاختبار. كل وصفة تشير إلى مرجعها.
import type { AgeGroup } from './body'
import type { GoalType } from './goals'
import { canDo, getExercise, type Exercise } from '../workouts/library'
import type { Muscle } from '../workouts/muscles'

export type Experience = 'beginner' | 'intermediate' | 'advanced'

export interface Prescription {
  sets: number
  repsMin: number // للتمارين الزمنية: ثوانٍ
  repsMax: number
  restSec: number
  refId: string
}

export interface PrescribeInput {
  ageGroup: AgeGroup
  experience: Experience
  goal: GoalType | null
}

export function prescribe(e: Exercise, c: PrescribeInput): Prescription {
  const youth = c.ageGroup !== 'adult'
  const novice = c.experience === 'beginner'

  if (e.pattern === 'warmup')
    return e.measure === 'time'
      ? { sets: 1, repsMin: 30, repsMax: 45, restSec: 15, refId: 'acsm_progression_2009' }
      : { sets: 1, repsMin: 10, repsMax: 15, restSec: 30, refId: 'acsm_progression_2009' }
  if (e.pattern === 'mobility') return { sets: 2, repsMin: 20, repsMax: 30, restSec: 15, refId: 'acsm_guidelines_flex' }
  if (e.pattern === 'cardio') {
    const min = youth || novice ? 10 : 15
    return { sets: 1, repsMin: min * 60, repsMax: (min + 10) * 60, restSec: 60, refId: 'who_pa_2020' }
  }
  if (e.measure === 'time')
    return { sets: novice || youth ? 2 : 3, repsMin: 20, repsMax: novice || youth ? 40 : 60, restSec: 45, refId: youth ? 'faigenbaum_youth_2009' : 'acsm_progression_2009' }

  // دون 18: أحمال خفيفة-متوسطة، تكرارات أعلى، أولوية للأسلوب (NSCA 2009)
  if (youth) {
    return {
      sets: novice ? 2 : 3,
      repsMin: novice ? 10 : 8,
      repsMax: novice ? 15 : 12,
      restSec: e.compound ? 90 : 60,
      refId: 'faigenbaum_youth_2009',
    }
  }

  // البالغون (ACSM 2009)
  const rest = e.compound ? 150 : 75
  if (novice) return { sets: e.compound ? 3 : 2, repsMin: 8, repsMax: 12, restSec: rest, refId: 'acsm_progression_2009' }
  const sets = c.experience === 'advanced' && e.compound ? 4 : 3
  if (c.goal === 'fitness') return { sets, repsMin: 10, repsMax: 15, restSec: e.compound ? 90 : 60, refId: 'acsm_progression_2009' }
  if (c.goal === 'muscle' || c.goal === 'recomp')
    return e.compound
      ? { sets, repsMin: 6, repsMax: 10, restSec: rest, refId: 'acsm_progression_2009' }
      : { sets, repsMin: 10, repsMax: 15, restSec: rest, refId: 'acsm_progression_2009' }
  return { sets, repsMin: 8, repsMax: 12, restSec: rest, refId: 'acsm_progression_2009' }
}

// ---------- الجدول ----------
export interface PlanItem {
  exerciseId: string
  sets: number
  repsMin: number
  repsMax: number
  restSec: number
}
export interface PlanDay {
  key: string
  name: string
  items: PlanItem[]
}
export interface GeneratedPlan {
  name: string
  split: string
  days: PlanDay[]
  basis: string[] // المراجع المستخدمة
  notes: string[]
}

// كل خانة = قائمة تفضيل؛ يُختار أول تمرين متاح يناسب المستوى ولم يُستخدم في اليوم.
const S = {
  squat: ['bb_squat', 'goblet_squat', 'leg_press', 'bw_squat'],
  squat2: ['leg_press', 'goblet_squat', 'bw_squat', 'bb_squat'],
  hinge: ['rdl', 'db_rdl', 'kb_swing', 'glute_bridge'],
  hinge2: ['hip_thrust', 'leg_curl', 'db_rdl', 'glute_bridge'],
  lunge: ['split_squat', 'db_lunge', 'bw_squat'],
  quadIso: ['leg_extension', 'db_lunge', 'split_squat', 'bw_squat'],
  hamIso: ['leg_curl', 'db_rdl', 'glute_bridge'],
  calf: ['calf_raise'],
  hpush: ['bb_bench', 'db_bench', 'machine_chest_press', 'pushup'],
  hpush2: ['incline_db_press', 'db_bench', 'machine_chest_press', 'pushup'],
  chestIso: ['cable_fly', 'db_fly', 'pushup'],
  vpush: ['db_ohp', 'bb_ohp', 'machine_shoulder_press', 'pike_pushup'],
  hpull: ['seated_cable_row', 'db_row', 'bb_row', 'band_row', 'inverted_row'],
  hpull2: ['bb_row', 'db_row', 'band_row', 'inverted_row'],
  vpull: ['lat_pulldown', 'pullup', 'band_pulldown', 'inverted_row'],
  lateral: ['lateral_raise', 'cable_lateral_raise', 'band_lateral_raise'],
  rear: ['face_pull', 'reverse_fly', 'band_pull_apart'],
  curl: ['db_curl', 'cable_curl', 'bb_curl', 'band_curl'],
  curl2: ['hammer_curl', 'bb_curl', 'band_curl'],
  ext: ['cable_pushdown', 'band_pushdown', 'bench_dip'],
  ext2: ['oh_db_extension', 'skull_crusher', 'diamond_pushup', 'bench_dip'],
  core: ['plank', 'dead_bug'],
  core2: ['dead_bug', 'side_plank', 'crunch'],
  core3: ['cable_crunch', 'hanging_knee_raise', 'crunch', 'side_plank'],
  cardio: ['treadmill_walk', 'bike', 'brisk_walk'],
  wUpper: ['arm_circles'],
  wLower: ['hip_hinge_drill'],
  wFull: ['jumping_jacks'],
} satisfies Record<string, string[]>
type Slot = keyof typeof S

const DAY: Record<string, { name: string; slots: Slot[] }> = {
  fbA: { name: 'جسم كامل أ', slots: ['wFull', 'squat', 'hpush', 'hpull', 'hinge', 'lateral', 'core'] },
  fbB: { name: 'جسم كامل ب', slots: ['wFull', 'hinge', 'vpush', 'vpull', 'lunge', 'curl', 'ext', 'core2'] },
  fbC: { name: 'جسم كامل ج', slots: ['wFull', 'squat2', 'hpush2', 'hpull2', 'hinge2', 'rear', 'core3'] },
  upA: { name: 'علوي أ', slots: ['wUpper', 'hpush', 'hpull', 'vpush', 'vpull', 'chestIso', 'lateral', 'curl', 'ext'] },
  upB: { name: 'علوي ب', slots: ['wUpper', 'hpush2', 'vpull', 'hpull2', 'chestIso', 'rear', 'curl2', 'ext2'] },
  loA: { name: 'سفلي أ', slots: ['wLower', 'squat', 'hinge', 'lunge', 'calf', 'core'] },
  loB: { name: 'سفلي ب', slots: ['wLower', 'squat2', 'hinge', 'hamIso', 'quadIso', 'calf', 'core3'] },
  push: { name: 'دفع', slots: ['wUpper', 'hpush', 'vpush', 'hpush2', 'lateral', 'ext', 'ext2'] },
  pull: { name: 'سحب', slots: ['wUpper', 'vpull', 'hpull', 'hpull2', 'rear', 'curl', 'curl2'] },
  legs: { name: 'أرجل', slots: ['wLower', 'squat', 'hinge', 'lunge', 'hamIso', 'calf', 'core2'] },
  cond: { name: 'لياقة ومرونة', slots: ['wFull', 'cardio', 'core2'] },
}

const SPLITS: Record<number, { name: string; days: string[] }> = {
  1: { name: 'جسم كامل', days: ['fbA'] },
  2: { name: 'جسم كامل', days: ['fbA', 'fbB'] },
  3: { name: 'جسم كامل', days: ['fbA', 'fbB', 'fbC'] },
  4: { name: 'علوي / سفلي', days: ['upA', 'loA', 'upB', 'loB'] },
  5: { name: 'علوي / سفلي + دفع / سحب / أرجل', days: ['upA', 'loA', 'push', 'pull', 'legs'] },
  6: { name: 'دفع / سحب / أرجل ×2', days: ['push', 'pull', 'legs', 'push', 'pull', 'legs'] },
  7: { name: 'دفع / سحب / أرجل ×2 + لياقة', days: ['push', 'pull', 'legs', 'push', 'pull', 'legs', 'cond'] },
}

const MOBILITY_BY_DAY: Record<string, string> = {
  fbA: 'hamstring_stretch', fbB: 'hip_flexor_stretch', fbC: 'chest_doorway_stretch',
  upA: 'chest_doorway_stretch', upB: 'child_pose', loA: 'hamstring_stretch', loB: 'hip_flexor_stretch',
  push: 'chest_doorway_stretch', pull: 'child_pose', legs: 'hamstring_stretch', cond: 'child_pose',
}

export interface PlanInput extends PrescribeInput {
  trainingDays: number
  available: Set<string>
}

const MAX_LEVEL: Record<Experience, number> = { beginner: 1, intermediate: 2, advanced: 3 }

function pick(slot: Slot, c: PlanInput, used: Set<string>): Exercise | null {
  const max = c.ageGroup === 'adult' ? MAX_LEVEL[c.experience] : Math.min(2, MAX_LEVEL[c.experience])
  const cands = (S[slot] as string[]).map(getExercise).filter((e) => canDo(e, c.available) && !used.has(e.id))
  return cands.find((e) => e.level <= max) ?? (c.ageGroup === 'adult' ? cands[0] : cands.find((e) => e.level <= 2)) ?? null
}

export function generatePlan(c: PlanInput): GeneratedPlan {
  const youth = c.ageGroup !== 'adult'
  const notes: string[] = []
  let days = Math.max(1, Math.min(7, Math.round(c.trainingDays)))
  let keys: string[]
  let split: string
  if (youth) {
    // NSCA: 2–3 جلسات مقاومة أسبوعيًا في أيام غير متتالية؛ الباقي نشاط هوائي ومرونة
    const strength = Math.min(days, 3)
    keys = SPLITS[strength].days.slice()
    split = 'جسم كامل'
    for (let i = strength; i < days; i++) keys.push('cond')
    notes.push('تدريب المقاومة لمن هم دون 18: 2–3 أيام غير متتالية بإشراف مؤهل، والأولوية لإتقان الأداء قبل زيادة الوزن.')
  } else {
    keys = SPLITS[days].days.slice()
    split = SPLITS[days].name
  }
  if (c.goal === 'fitness') notes.push('هدفك اللياقة: أضفنا تمرين لياقة في نهاية كل يوم.')

  const count: Record<string, number> = {}
  const planDays: PlanDay[] = keys.map((k) => {
    count[k] = (count[k] ?? 0) + 1
    const def = DAY[k]
    const used = new Set<string>()
    const items: PlanItem[] = []
    const slots: Slot[] = [...def.slots]
    if (c.goal === 'fitness' && k !== 'cond') slots.push('cardio')
    for (const s of slots) {
      const e = pick(s, c, used)
      if (!e) continue
      used.add(e.id)
      const p = prescribe(e, c)
      items.push({ exerciseId: e.id, sets: p.sets, repsMin: p.repsMin, repsMax: p.repsMax, restSec: p.restSec })
    }
    const mob = getExercise(MOBILITY_BY_DAY[k])
    const p = prescribe(mob, c)
    items.push({ exerciseId: mob.id, sets: p.sets, repsMin: p.repsMin, repsMax: p.repsMax, restSec: p.restSec })
    const dup = keys.filter((x) => x === k).length > 1
    return { key: `${k}${count[k]}`, name: dup ? `${def.name} ${count[k]}` : def.name, items }
  })
  days = planDays.length
  const basis = youth ? ['faigenbaum_youth_2009', 'who_pa_2020', 'acsm_guidelines_flex'] : ['acsm_progression_2009', 'schoenfeld_volume_2017', 'acsm_guidelines_flex']
  if (c.goal === 'fitness') basis.push('who_pa_2020')
  return { name: `${split} · ${days} أيام`, split, days: planDays, basis, notes }
}

/** عدد المجموعات الأسبوعية لكل عضلة (العضلة الأساسية = 1، المساعدة = 0.5) — تمارين المقاومة فقط */
export function weeklySets(days: PlanDay[]): Partial<Record<Muscle, number>> {
  const out: Partial<Record<Muscle, number>> = {}
  for (const d of days)
    for (const it of d.items) {
      const e = getExercise(it.exerciseId)
      if (['warmup', 'mobility', 'cardio'].includes(e.pattern)) continue
      for (const m of e.primary) out[m] = (out[m] ?? 0) + it.sets
      for (const m of e.secondary) out[m] = (out[m] ?? 0) + it.sets * 0.5
    }
  return out
}

/** تقدير مدة اليوم بالدقائق: (زمن المجموعة + الراحة) لكل مجموعة */
export function estimateMinutes(d: PlanDay): number {
  let s = 0
  for (const it of d.items) {
    const e = getExercise(it.exerciseId)
    const work = e.measure === 'time' ? (it.repsMin + it.repsMax) / 2 : 40
    s += it.sets * (work + it.restSec)
  }
  return Math.max(5, Math.round(s / 60 / 5) * 5)
}
