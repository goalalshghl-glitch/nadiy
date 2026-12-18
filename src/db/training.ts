// طبقة الوصول لبيانات التدريب: الجدول، الجلسات، المجموعات.
import { db, type Plan, type Profile, type Session, type SessionItem, type WorkSet } from './db'
import { today } from './repo'
import { ageAt, ageGroup } from '../engine/body'
import type { GoalType } from '../engine/goals'
import { generatePlan, type PlanInput } from '../engine/training'
import type { Effort, PastSession } from '../engine/progression'
import { availableEquipment } from '../workouts/muscles'
import { getExercise } from '../workouts/library'

const now = () => new Date().toISOString()
const uuid = () => crypto.randomUUID()

export function planInput(p: Profile, goal: GoalType | null, at = new Date()): PlanInput {
  return {
    ageGroup: ageGroup(ageAt(p.birthDate, at)),
    experience: p.experience,
    goal,
    trainingDays: p.trainingDays,
    available: availableEquipment(p.gymType, p.equipment),
  }
}

// ---------- الجدول ----------
export async function activePlan(): Promise<Plan | undefined> {
  return (await db.plans.where('status').equals('active').toArray()).find((p) => !p.deletedAt)
}

/** يولّد جدولًا جديدًا ويؤرشف السابق (لا يُحذف التاريخ) */
export async function createPlan(input: PlanInput): Promise<Plan> {
  const g = generatePlan(input)
  const t = now()
  const plan: Plan = { id: uuid(), ...g, status: 'active', createdAt: t, updatedAt: t, deletedAt: null }
  await db.transaction('rw', db.plans, async () => {
    for (const a of await db.plans.where('status').equals('active').toArray())
      await db.plans.update(a.id, { status: 'archived', updatedAt: t })
    await db.plans.add(plan)
  })
  return plan
}

let inflight: Promise<Plan> | null = null
export function ensurePlan(input: PlanInput): Promise<Plan> {
  inflight ??= (async () => (await activePlan()) ?? createPlan(input))().finally(() => { inflight = null })
  return inflight
}

export async function replacePlanExercise(planId: string, dayKey: string, index: number, exerciseId: string) {
  getExercise(exerciseId)
  const plan = await db.plans.get(planId)
  if (!plan) throw new Error('الجدول غير موجود')
  const days = plan.days.map((d) =>
    d.key !== dayKey ? d : { ...d, items: d.items.map((it, i) => (i === index ? { ...it, exerciseId } : it)) },
  )
  await db.plans.update(planId, { days, updatedAt: now() })
}

/** اليوم التالي في الدورة = بعد آخر يوم أُنجز من هذا الجدول (مستقل عن التقويم) */
export async function nextDayKey(plan: Plan): Promise<string> {
  const done = (await db.sessions.where('status').equals('done').toArray())
    .filter((s) => s.planId === plan.id && !s.deletedAt)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
  const last = done[0]
  const i = last ? plan.days.findIndex((d) => d.key === last.dayKey) : -1
  return plan.days[(i + 1) % plan.days.length].key
}

// ---------- الجلسات ----------
export async function activeSession(): Promise<Session | undefined> {
  return (await db.sessions.where('status').equals('active').toArray()).find((s) => !s.deletedAt)
}

export async function startSession(plan: Plan, dayKey: string): Promise<Session> {
  const existing = await activeSession()
  if (existing) return existing
  const day = plan.days.find((d) => d.key === dayKey)
  if (!day) throw new Error('اليوم غير موجود في الجدول')
  const t = now()
  const s: Session = {
    id: uuid(), planId: plan.id, dayKey, dayName: day.name, date: today(), startedAt: t, endedAt: null, status: 'active',
    items: day.items.map((it) => ({ ...it, status: 'todo', replacedFrom: null, note: '' })),
    effort: null, pain: false, note: '', restEndsAt: null, restTotal: null, createdAt: t, updatedAt: t, deletedAt: null,
  }
  await db.sessions.add(s)
  return s
}

async function patchItem(sessionId: string, index: number, patch: Partial<SessionItem>, extra: Partial<Session> = {}) {
  const s = await db.sessions.get(sessionId)
  if (!s) throw new Error('الجلسة غير موجودة')
  if (s.status !== 'active') throw new Error('الجلسة منتهية')
  const items = s.items.map((it, i) => (i === index ? { ...it, ...patch } : it))
  await db.sessions.update(sessionId, { items, ...extra, updatedAt: now() })
}

export async function setsFor(sessionId: string, exerciseId?: string): Promise<WorkSet[]> {
  const all = await db.sets.where('sessionId').equals(sessionId).toArray()
  return all
    .filter((x) => !x.deletedAt && (!exerciseId || x.exerciseId === exerciseId))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export function validateSet(exerciseId: string, v: { weightKg: number | null; reps: number | null }): string | null {
  const e = getExercise(exerciseId)
  if (v.reps == null || !Number.isFinite(v.reps) || v.reps <= 0) return e.measure === 'time' ? 'أدخل المدة بالثواني' : 'أدخل عدد التكرارات'
  if (!Number.isInteger(v.reps)) return 'القيمة يجب أن تكون عددًا صحيحًا'
  if (e.measure === 'reps' && v.reps > 100) return 'عدد تكرارات غير منطقي'
  if (e.measure === 'time' && v.reps > 7200) return 'المدة أطول من المسموح'
  if (v.weightKg != null && (!Number.isFinite(v.weightKg) || v.weightKg < 0 || v.weightKg > 500)) return 'وزن غير صالح'
  return null
}

/** يسجّل مجموعة ويبدأ مؤقت الراحة. يُعلَّم التمرين منجزًا عند اكتمال المجموعات المخططة. */
export async function logSet(sessionId: string, index: number, v: { weightKg: number | null; reps: number | null }): Promise<WorkSet> {
  const s = await db.sessions.get(sessionId)
  if (!s || s.status !== 'active') throw new Error('لا توجد جلسة نشطة')
  const item = s.items[index]
  if (!item) throw new Error('تمرين غير موجود')
  const err = validateSet(item.exerciseId, v)
  if (err) throw new Error(err)
  const existing = await setsFor(sessionId, item.exerciseId)
  const t = now()
  const set: WorkSet = { id: uuid(), sessionId, exerciseId: item.exerciseId, idx: existing.length, weightKg: getExercise(item.exerciseId).loaded ? v.weightKg : null, reps: v.reps, createdAt: t, updatedAt: t, deletedAt: null }
  const completes = existing.length + 1 >= item.sets
  const isLastOverall = completes && s.items.every((it, i) => i === index || it.status !== 'todo')
  await db.transaction('rw', db.sets, db.sessions, async () => {
    await db.sets.add(set)
    await patchItem(sessionId, index, completes ? { status: 'done' } : { status: item.status === 'skipped' ? 'todo' : item.status },
      isLastOverall ? { restEndsAt: null, restTotal: null } : { restEndsAt: Date.now() + item.restSec * 1000, restTotal: item.restSec })
  })
  return set
}

export async function deleteSet(setId: string) {
  const set = await db.sets.get(setId)
  if (!set) return
  const t = now()
  await db.sets.update(setId, { deletedAt: t, updatedAt: t })
  const s = await db.sessions.get(set.sessionId)
  if (s?.status === 'active') {
    const left = (await setsFor(s.id, set.exerciseId)).length
    const items = s.items.map((it) => (it.exerciseId === set.exerciseId && it.status === 'done' && left < it.sets ? { ...it, status: 'todo' as const } : it))
    await db.sessions.update(s.id, { items, updatedAt: t })
  }
}

export async function markItemDone(sessionId: string, index: number) {
  await patchItem(sessionId, index, { status: 'done' })
}

export async function skipItem(sessionId: string, index: number) {
  await patchItem(sessionId, index, { status: 'skipped' })
}

export async function unskipItem(sessionId: string, index: number) {
  await patchItem(sessionId, index, { status: 'todo' })
}

/** الاستبدال مسموح فقط قبل تسجيل أي مجموعة للتمرين */
export async function replaceItem(sessionId: string, index: number, exerciseId: string) {
  const s = await db.sessions.get(sessionId)
  if (!s) throw new Error('الجلسة غير موجودة')
  const item = s.items[index]
  if ((await setsFor(sessionId, item.exerciseId)).length) throw new Error('لا يمكن الاستبدال بعد تسجيل مجموعات')
  getExercise(exerciseId)
  await patchItem(sessionId, index, { exerciseId, replacedFrom: item.replacedFrom ?? item.exerciseId, status: 'todo' })
}

export async function setItemNote(sessionId: string, index: number, note: string) {
  await patchItem(sessionId, index, { note: note.slice(0, 500) })
}

export async function setRest(sessionId: string, seconds: number | null) {
  await db.sessions.update(sessionId, { restEndsAt: seconds ? Date.now() + seconds * 1000 : null, restTotal: seconds, updatedAt: now() })
}

export async function extendRest(sessionId: string, seconds: number) {
  const s = await db.sessions.get(sessionId)
  if (!s?.restEndsAt) return
  await db.sessions.update(sessionId, { restEndsAt: s.restEndsAt + seconds * 1000, restTotal: (s.restTotal ?? 0) + seconds, updatedAt: now() })
}

export async function finishSession(sessionId: string, f: { effort: Effort | null; pain: boolean; note: string }) {
  const s = await db.sessions.get(sessionId)
  if (!s || s.status !== 'active') throw new Error('لا توجد جلسة نشطة')
  const sets = await setsFor(sessionId)
  if (!sets.length) throw new Error('سجّل مجموعة واحدة على الأقل، أو ألغِ الجلسة')
  const t = now()
  await db.sessions.update(sessionId, { status: 'done', endedAt: t, effort: f.effort, pain: f.pain, note: f.note.slice(0, 1000), restEndsAt: null, restTotal: null, updatedAt: t })
}

/** إلغاء جلسة لم تكتمل — تبقى محفوظة كسجل ملغى ولا تدخل في الإحصائيات */
export async function discardSession(sessionId: string) {
  const t = now()
  await db.sessions.update(sessionId, { status: 'discarded', endedAt: t, restEndsAt: null, updatedAt: t })
}

export async function doneSessions(): Promise<Session[]> {
  return (await db.sessions.where('status').equals('done').toArray())
    .filter((s) => !s.deletedAt)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
}

/** آخر الجلسات المنجزة لتمرين معيّن (الأحدث أولًا) — مدخل محرك التقدم */
export async function exerciseHistory(exerciseId: string, limit = 5, excludeSessionId?: string): Promise<(PastSession & { date: string; sessionId: string })[]> {
  const sets = (await db.sets.where('exerciseId').equals(exerciseId).toArray()).filter((x) => !x.deletedAt && x.sessionId !== excludeSessionId)
  const ids = [...new Set(sets.map((x) => x.sessionId))]
  const sessions = (await db.sessions.bulkGet(ids)).filter((s): s is Session => !!s && s.status === 'done' && !s.deletedAt)
  return sessions
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    .slice(0, limit)
    .map((s) => ({
      sessionId: s.id,
      date: s.date,
      effort: s.effort,
      pain: s.pain,
      sets: sets.filter((x) => x.sessionId === s.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt)).map((x) => ({ weightKg: x.weightKg, reps: x.reps })),
    }))
}

export function sessionVolume(sets: WorkSet[]): number {
  return Math.round(sets.reduce((a, x) => a + (x.weightKg ?? 0) * (getExercise(x.exerciseId).measure === 'reps' ? x.reps ?? 0 : 0), 0))
}
