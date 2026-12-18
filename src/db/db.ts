// قاعدة البيانات المحلية (IndexedDB عبر Dexie) — Local-first.
// كل سجل جاهز للمزامنة: id (uuid) + updatedAt + deletedAt (حذف ناعم).
import Dexie, { type Table } from 'dexie'
import type { Sex } from '../engine/body'
import type { GoalType } from '../engine/goals'
import type { PlanDay } from '../engine/training'
import type { Effort } from '../engine/progression'
import type { NutritionPlan } from '../engine/nutrition'
import type { Food } from '../nutrition/types'

export type Experience = 'beginner' | 'intermediate' | 'advanced'
export type Activity = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active'
export type GymType = 'full_gym' | 'home_basic' | 'bodyweight'

export interface Profile {
  id: 'me'
  name: string
  birthDate: string
  sex: Sex | null
  heightCm: number
  experience: Experience
  trainingDays: number
  activity: Activity
  gymType: GymType
  equipment: string[]
  avatar: string | null // data URL مصغّر
  createdAt: string
  updatedAt: string
}

export interface Measurement {
  id: string
  date: string // YYYY-MM-DD
  weightKg: number
  waistCm: number | null
  chestCm: number | null
  armCm: number | null
  hipCm: number | null
  thighCm: number | null
  note: string
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}

export interface Goal {
  id: string
  type: GoalType
  startDate: string
  startWeightKg: number | null
  targetWeightKg: number | null
  note: string
  status: 'active' | 'archived'
  endedAt: string | null
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}

export interface Plan {
  id: string
  name: string
  split: string
  days: PlanDay[]
  basis: string[]
  notes: string[]
  status: 'active' | 'archived'
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}

export interface SessionItem {
  exerciseId: string
  sets: number
  repsMin: number
  repsMax: number
  restSec: number
  status: 'todo' | 'done' | 'skipped'
  replacedFrom: string | null
  note: string
}

export interface Session {
  id: string
  planId: string | null
  dayKey: string | null
  dayName: string
  date: string // YYYY-MM-DD
  startedAt: string
  endedAt: string | null
  status: 'active' | 'done' | 'discarded'
  items: SessionItem[]
  effort: Effort | null
  pain: boolean
  note: string
  restEndsAt: number | null // ms — يبقى بعد إعادة التحميل
  restTotal: number | null
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}

export interface WorkSet {
  id: string
  sessionId: string
  exerciseId: string
  idx: number // ترتيب المجموعة داخل التمرين
  weightKg: number | null
  reps: number | null // أو الثواني للتمارين الزمنية
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}

export type MealKey = 'breakfast' | 'lunch' | 'dinner' | 'snack'

export interface FoodLog {
  id: string
  date: string
  meal: MealKey
  foodId: string
  name: string // لقطة وقت التسجيل
  grams: number
  kcal: number
  p: number
  c: number
  f: number
  estimated: boolean // قيمة تقديرية (طعام مُدخل من المستخدم أو ناقص البيانات)
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}

export interface CustomFood extends Food {
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}

export interface SavedMeal {
  id: string
  name: string
  items: { foodId: string; grams: number }[]
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}

export interface NutritionSnapshot {
  id: string
  date: string
  weightKg: number | null
  plan: NutritionPlan
  hash: string
  createdAt: string
}

export interface CommitmentConfig {
  id: 'me'
  startDate: string
  targetDays: number
  weekdays: number[]
  history: { at: string; change: string }[] // سجل التعديلات بموافقة المستخدم
  updatedAt: string
}

export interface PauseRow {
  id: string
  start: string
  end: string | null
  reason: string
  createdAt: string
  updatedAt: string
}

export type Pose = 'front' | 'side' | 'back'
export interface ProgressPhoto {
  id: string
  date: string
  pose: Pose
  dataUrl: string
  note: string
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}

export interface Conflict {
  id: string
  tbl: string
  recordId: string
  kept: 'local' | 'remote'
  keptData: unknown
  otherData: unknown
  at: string
  resolved: boolean
}

export interface Setting {
  key: string
  value: unknown
}

export class NadiyDB extends Dexie {
  profile!: Table<Profile, string>
  measurements!: Table<Measurement, string>
  goals!: Table<Goal, string>
  settings!: Table<Setting, string>
  plans!: Table<Plan, string>
  sessions!: Table<Session, string>
  sets!: Table<WorkSet, string>
  foodLogs!: Table<FoodLog, string>
  customFoods!: Table<CustomFood, string>
  savedMeals!: Table<SavedMeal, string>
  favorites!: Table<{ foodId: string; createdAt: string; updatedAt: string; deletedAt: string | null }, string>
  nutritionPlans!: Table<NutritionSnapshot, string>
  water!: Table<{ date: string; ml: number; updatedAt: string }, string>
  commitment!: Table<CommitmentConfig, string>
  pauses!: Table<PauseRow, string>
  photos!: Table<ProgressPhoto, string>
  conflicts!: Table<Conflict, string>

  constructor(name = 'nadiy') {
    super(name)
    this.version(1).stores({
      profile: 'id',
      measurements: 'id, date, updatedAt, deletedAt',
      goals: 'id, status, startDate, updatedAt',
      settings: 'key',
    })
    this.version(2).stores({
      plans: 'id, status, updatedAt',
      sessions: 'id, status, date, startedAt, updatedAt',
      sets: 'id, sessionId, exerciseId, createdAt, updatedAt',
    })
    this.version(3).stores({
      foodLogs: 'id, date, foodId, createdAt, updatedAt',
      customFoods: 'id, updatedAt',
      savedMeals: 'id, updatedAt',
      favorites: 'foodId',
      nutritionPlans: 'id, createdAt',
      water: 'date',
    })
    this.version(4).stores({
      commitment: 'id',
      pauses: 'id, start',
      photos: 'id, date, pose, updatedAt',
    })
    this.version(5).stores({ conflicts: 'id, at, resolved' }).upgrade(async (tx) => {
      await tx.table('favorites').toCollection().modify((f: { createdAt: string; updatedAt?: string; deletedAt?: string | null }) => { f.updatedAt ??= f.createdAt; f.deletedAt ??= null })
    })
  }
}

export let db = new NadiyDB()

// للاختبارات فقط
export function _useDb(d: NadiyDB) {
  db = d
}
