// طبقة بيانات الالتزام والتوقف وصور التقدم وبيانات الإحصائيات.
import { db, type CommitmentConfig, type Pose, type Profile } from './db'
import { listMeasurements, today } from './repo'
import { doneSessions, setsFor } from './training'
import { computeCommitment, defaultWeekdays } from '../engine/commitment'
import { getExercise } from '../workouts/library'
import type { Muscle } from '../workouts/muscles'

const now = () => new Date().toISOString()
const uuid = () => crypto.randomUUID()

export async function getCommitment(p: Profile): Promise<CommitmentConfig> {
  const c = await db.commitment.get('me')
  if (c) return c
  const plans = await db.plans.orderBy('id').toArray()
  const firstPlan = plans.map((x) => x.createdAt).sort()[0]
  const firstSession = (await db.sessions.toArray()).filter((s) => s.status === 'done').map((s) => s.date).sort()[0]
  const start = [firstPlan?.slice(0, 10), firstSession, p.createdAt.slice(0, 10)].filter(Boolean).sort()[0] ?? today()
  return { id: 'me', startDate: start, targetDays: Math.max(1, p.trainingDays) * 12, weekdays: defaultWeekdays(p.trainingDays), history: [], updatedAt: now() }
}

/** تعديل إعدادات الالتزام — يُستدعى فقط بعد موافقة صريحة في الواجهة، ويُسجَّل في السجل */
export async function updateCommitment(p: Profile, patch: Partial<Pick<CommitmentConfig, 'startDate' | 'targetDays' | 'weekdays'>>, change: string) {
  const c = await getCommitment(p)
  if (patch.targetDays != null && (!Number.isInteger(patch.targetDays) || patch.targetDays < 1 || patch.targetDays > 1000)) throw new Error('عدد الأيام غير صالح')
  if (patch.weekdays && !patch.weekdays.length) throw new Error('اختر يوم تدريب واحدًا على الأقل')
  await db.commitment.put({ ...c, ...patch, history: [...c.history, { at: now(), change }], updatedAt: now() })
}

export async function trainedDates(): Promise<string[]> {
  return [...new Set((await doneSessions()).map((s) => s.date))]
}

export async function listPauses() {
  return (await db.pauses.toArray()).filter((p) => p.end == null || p.end >= p.start).sort((a, b) => a.start.localeCompare(b.start))
}
export async function activePause() {
  return (await listPauses()).find((x) => x.end == null)
}
export async function pausePlan(reason: string) {
  if (await activePause()) throw new Error('الخطة متوقفة بالفعل')
  const t = now()
  await db.pauses.add({ id: uuid(), start: today(), end: null, reason: reason.slice(0, 200), createdAt: t, updatedAt: t })
}
export async function resumePlan() {
  const a = await activePause()
  if (!a) return
  // التوقف ينتهي أمس؛ إن بدأ اليوم واستُؤنف اليوم يُلغى بلا أثر
  const y = new Date(); y.setDate(y.getDate() - 1)
  // استئناف في نفس اليوم: نهاية قبل البداية = فترة فارغة (يبقى السجل للمزامنة)
  await db.pauses.update(a.id, { end: today(y), updatedAt: now() })
}

export async function commitmentNow(p: Profile) {
  const c = await getCommitment(p)
  const pauses = await listPauses()
  return { config: c, result: computeCommitment({ startDate: c.startDate, targetDays: c.targetDays, weekdays: c.weekdays, trainedDates: await trainedDates(), pauses, today: today() }), pauses }
}

// ---------- صور التقدم (محلية فقط) ----------
export async function addPhoto(date: string, pose: Pose, dataUrl: string, note = '') {
  if (!dataUrl.startsWith('data:image/')) throw new Error('صورة غير صالحة')
  const t = now()
  await db.photos.add({ id: uuid(), date, pose, dataUrl, note: note.slice(0, 200), createdAt: t, updatedAt: t, deletedAt: null })
}
export async function listPhotos() {
  return (await db.photos.toArray()).filter((x) => !x.deletedAt).sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt))
}
export async function deletePhoto(id: string) {
  const t = now()
  await db.photos.update(id, { deletedAt: t, updatedAt: t, dataUrl: '' })
}

// ---------- بيانات الإحصائيات ----------
export async function weightSeries() {
  // قياس واحد لكل يوم (الأحدث)
  const seen = new Set<string>()
  return (await listMeasurements()).filter((m) => !seen.has(m.date) && seen.add(m.date)).map((m) => ({ date: m.date, v: m.weightKg })).reverse()
}

/** المجموعات لكل عضلة (الأساسية=1، المساعدة=0.5) في نطاق تاريخ */
export async function muscleSets(from: string, to: string): Promise<Partial<Record<Muscle, number>>> {
  const out: Partial<Record<Muscle, number>> = {}
  for (const s of (await doneSessions()).filter((x) => x.date >= from && x.date <= to))
    for (const w of await setsFor(s.id)) {
      const e = getExercise(w.exerciseId)
      if (['warmup', 'mobility', 'cardio'].includes(e.pattern)) continue
      for (const m of e.primary) out[m] = (out[m] ?? 0) + 1
      for (const m of e.secondary) out[m] = (out[m] ?? 0) + 0.5
    }
  return out
}

export async function sessionsInRange(from: string, to: string) {
  const ss = (await doneSessions()).filter((x) => x.date >= from && x.date <= to)
  let sets = 0, volume = 0, minutes = 0
  for (const s of ss) {
    const ws = await setsFor(s.id)
    sets += ws.length
    volume += ws.reduce((a, w) => a + (w.weightKg ?? 0) * (getExercise(w.exerciseId).measure === 'reps' ? w.reps ?? 0 : 0), 0)
    if (s.endedAt) minutes += (new Date(s.endedAt).getTime() - new Date(s.startedAt).getTime()) / 60000
  }
  return { sessions: ss.length, sets, volume: Math.round(volume), minutes: Math.round(minutes) }
}

/** أفضل وزن عامل لكل جلسة لتمرين (سجل الأوزان الرياضية) */
export async function exerciseProgress(exerciseId: string) {
  const ss = (await doneSessions()).slice().reverse()
  const out: { date: string; v: number; reps: number }[] = []
  for (const s of ss) {
    const ws = (await setsFor(s.id, exerciseId)).filter((w) => w.weightKg != null)
    if (!ws.length) continue
    const best = ws.reduce((a, b) => (b.weightKg! > a.weightKg! || (b.weightKg === a.weightKg && (b.reps ?? 0) > (a.reps ?? 0)) ? b : a))
    out.push({ date: s.date, v: best.weightKg!, reps: best.reps ?? 0 })
  }
  return out
}

export async function loggedExercises(): Promise<string[]> {
  const ids = new Set<string>()
  for (const s of await doneSessions()) for (const w of await setsFor(s.id)) if (w.weightKg != null) ids.add(w.exerciseId)
  return [...ids]
}

export async function nutritionDays(from: string, to: string) {
  const rows = (await db.foodLogs.toArray()).filter((x) => !x.deletedAt && x.date >= from && x.date <= to)
  const by = new Map<string, { kcal: number; p: number }>()
  for (const r of rows) { const d = by.get(r.date) ?? { kcal: 0, p: 0 }; d.kcal += r.kcal; d.p += r.p; by.set(r.date, d) }
  return [...by.entries()].map(([date, v]) => ({ date, kcal: Math.round(v.kcal), p: Math.round(v.p) })).sort((a, b) => a.date.localeCompare(b.date))
}
