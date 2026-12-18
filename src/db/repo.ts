// طبقة الوصول للبيانات — الواجهة لا تكتب في الجداول مباشرة.
import { db, type Goal, type Measurement, type Profile } from './db'
import type { GoalType } from '../engine/goals'

const now = () => new Date().toISOString()
const uuid = () => crypto.randomUUID()

export function today(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

// ---------- الملف الشخصي ----------
export async function getProfile() {
  return db.profile.get('me')
}

export async function saveProfile(p: Omit<Profile, 'id' | 'createdAt' | 'updatedAt'>) {
  const existing = await db.profile.get('me')
  const t = now()
  await db.profile.put({ ...p, id: 'me', createdAt: existing?.createdAt ?? t, updatedAt: t })
}

// ---------- القياسات (السجل لا يُحذف عند التحديث) ----------
export type MeasurementInput = Pick<
  Measurement,
  'date' | 'weightKg' | 'waistCm' | 'chestCm' | 'armCm' | 'hipCm' | 'thighCm' | 'note'
>

export async function addMeasurement(m: MeasurementInput): Promise<string> {
  const t = now()
  const id = uuid()
  await db.measurements.add({ ...m, id, createdAt: t, updatedAt: t, deletedAt: null })
  return id
}

export async function updateMeasurement(id: string, patch: Partial<MeasurementInput>) {
  await db.measurements.update(id, { ...patch, updatedAt: now() })
}

export async function deleteMeasurement(id: string) {
  const t = now()
  await db.measurements.update(id, { deletedAt: t, updatedAt: t })
}

export async function listMeasurements(): Promise<Measurement[]> {
  const all = await db.measurements.toArray()
  return all
    .filter((m) => !m.deletedAt)
    .sort((a, b) => (a.date === b.date ? b.createdAt.localeCompare(a.createdAt) : b.date.localeCompare(a.date)))
}

export async function latestMeasurement() {
  return (await listMeasurements())[0]
}

// ---------- الأهداف (الهدف الجديد يؤرشف السابق) ----------
export async function setGoal(g: {
  type: GoalType
  targetWeightKg: number | null
  note: string
}): Promise<string> {
  const t = now()
  const latest = await latestMeasurement()
  const id = uuid()
  await db.transaction('rw', db.goals, async () => {
    const actives = await db.goals.where('status').equals('active').toArray()
    for (const a of actives)
      await db.goals.update(a.id, { status: 'archived', endedAt: t, updatedAt: t })
    await db.goals.add({
      id,
      type: g.type,
      startDate: today(),
      startWeightKg: latest?.weightKg ?? null,
      targetWeightKg: g.targetWeightKg,
      note: g.note,
      status: 'active',
      endedAt: null,
      createdAt: t,
      updatedAt: t,
      deletedAt: null,
    })
  })
  return id
}

export async function activeGoal(): Promise<Goal | undefined> {
  return (await db.goals.where('status').equals('active').toArray()).find((g) => !g.deletedAt)
}

export async function goalHistory(): Promise<Goal[]> {
  const all = await db.goals.toArray()
  return all.filter((g) => !g.deletedAt).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

// ---------- الإعدادات ----------
export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const s = await db.settings.get(key)
  return (s?.value as T) ?? fallback
}
export async function setSetting(key: string, value: unknown) {
  await db.settings.put({ key, value })
}

// ---------- التصدير والحذف ----------
export async function exportAll() {
  return {
    app: 'NADIY',
    schema: 4,
    exportedAt: now(),
    profile: (await db.profile.get('me')) ?? null,
    measurements: await db.measurements.toArray(),
    goals: await db.goals.toArray(),
    plans: await db.plans.toArray(),
    sessions: await db.sessions.toArray(),
    sets: await db.sets.toArray(),
    foodLogs: await db.foodLogs.toArray(),
    customFoods: await db.customFoods.toArray(),
    savedMeals: await db.savedMeals.toArray(),
    favorites: await db.favorites.toArray(),
    nutritionPlans: await db.nutritionPlans.toArray(),
    water: await db.water.toArray(),
    commitment: await db.commitment.toArray(),
    pauses: await db.pauses.toArray(),
    photos: await db.photos.toArray(),
  }
}

export async function wipeAll() {
  const tables = [db.profile, db.measurements, db.goals, db.settings, db.plans, db.sessions, db.sets, db.foodLogs, db.customFoods, db.savedMeals, db.favorites, db.nutritionPlans, db.water, db.commitment, db.pauses, db.photos, db.conflicts]
  await db.transaction('rw', tables, async () => {
    await Promise.all(tables.map((t) => t.clear()))
  })
}
