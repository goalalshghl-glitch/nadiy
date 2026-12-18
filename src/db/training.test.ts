import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { NadiyDB, _useDb, db, type Profile } from './db'
import * as tr from './training'

let n = 0
beforeEach(() => { _useDb(new NadiyDB('tr-' + n++)) })

const profile: Profile = {
  id: 'me', name: 'علي', birthDate: '2000-01-01', sex: 'male', heightCm: 175, experience: 'intermediate', trainingDays: 3,
  activity: 'moderate', gymType: 'full_gym', equipment: [], avatar: null, createdAt: '', updatedAt: '',
}
const input = () => tr.planInput(profile, 'muscle', new Date('2026-12-18'))

async function startFirst() {
  const plan = await tr.ensurePlan(input())
  const s = await tr.startSession(plan, plan.days[0].key)
  const k = s.items.findIndex((i) => i.exerciseId === 'bb_squat')
  return { plan, s, k }
}

describe('بيانات التدريب', () => {
  it('ensurePlan لا يكرر الجدول، والتوليد الجديد يؤرشف القديم', async () => {
    const [a, b] = await Promise.all([tr.ensurePlan(input()), tr.ensurePlan(input())])
    expect(a.id).toBe(b.id)
    const c = await tr.createPlan(input())
    expect((await tr.activePlan())!.id).toBe(c.id)
    expect((await db.plans.get(a.id))!.status).toBe('archived')
  })
  it('جلسة واحدة نشطة فقط', async () => {
    const { plan, s } = await startFirst()
    const again = await tr.startSession(plan, plan.days[1].key)
    expect(again.id).toBe(s.id)
  })
  it('تسجيل المجموعات يبدأ الراحة ويُكمل التمرين عند الوصول للمخطط', async () => {
    const { s, k } = await startFirst()
    const planned = s.items[k].sets
    await tr.logSet(s.id, k, { weightKg: 80, reps: 10 })
    let cur = (await db.sessions.get(s.id))!
    expect(cur.restEndsAt! - Date.now()).toBeGreaterThan((s.items[k].restSec - 2) * 1000)
    for (let i = 1; i < planned; i++) await tr.logSet(s.id, k, { weightKg: 80, reps: 10 })
    cur = (await db.sessions.get(s.id))!
    expect(cur.items[k].status).toBe('done')
  })
  it('حذف مجموعة يعيد التمرين لغير مكتمل (حذف ناعم)', async () => {
    const { s, k } = await startFirst()
    const sets = []
    for (let i = 0; i < s.items[k].sets; i++) sets.push(await tr.logSet(s.id, k, { weightKg: 80, reps: 10 }))
    await tr.deleteSet(sets[0].id)
    expect((await db.sessions.get(s.id))!.items[k].status).toBe('todo')
    expect((await db.sets.get(sets[0].id))!.deletedAt).not.toBeNull()
  })
  it('رفض القيم غير الصالحة', async () => {
    const { s, k } = await startFirst()
    await expect(tr.logSet(s.id, k, { weightKg: 80, reps: 0 })).rejects.toThrow()
    await expect(tr.logSet(s.id, k, { weightKg: -5, reps: 8 })).rejects.toThrow()
    await expect(tr.logSet(s.id, k, { weightKg: 80, reps: 8.5 })).rejects.toThrow()
  })
  it('التخطي والاستبدال (الاستبدال ممنوع بعد التسجيل)', async () => {
    const { s, k } = await startFirst()
    await tr.skipItem(s.id, k)
    expect((await db.sessions.get(s.id))!.items[k].status).toBe('skipped')
    await tr.replaceItem(s.id, k, 'goblet_squat')
    let cur = (await db.sessions.get(s.id))!
    expect(cur.items[k].exerciseId).toBe('goblet_squat'); expect(cur.items[k].replacedFrom).toBe('bb_squat')
    await tr.logSet(s.id, k, { weightKg: 24, reps: 10 })
    await expect(tr.replaceItem(s.id, k, 'leg_press')).rejects.toThrow()
    cur = (await db.sessions.get(s.id))!
    expect(cur.items[k].status).toBe('todo')
  })
  it('الإنهاء يحتاج مجموعة واحدة على الأقل، والدورة تنتقل لليوم التالي', async () => {
    const { plan, s, k } = await startFirst()
    await expect(tr.finishSession(s.id, { effort: 'ok', pain: false, note: '' })).rejects.toThrow()
    await tr.logSet(s.id, k, { weightKg: 80, reps: 10 })
    await tr.finishSession(s.id, { effort: 'hard', pain: false, note: 'جيد' })
    expect(await tr.activeSession()).toBeUndefined()
    expect(await tr.nextDayKey(plan)).toBe(plan.days[1].key)
  })
  it('الجلسة الملغاة لا تدخل في السجل ولا تحرك الدورة', async () => {
    const { plan, s, k } = await startFirst()
    await tr.logSet(s.id, k, { weightKg: 80, reps: 10 })
    await tr.discardSession(s.id)
    expect(await tr.doneSessions()).toHaveLength(0)
    expect(await tr.exerciseHistory('bb_squat')).toHaveLength(0)
    expect(await tr.nextDayKey(plan)).toBe(plan.days[0].key)
  })
  it('سجل التمرين يعيد الجلسات المنجزة الأحدث أولًا', async () => {
    for (const w of [80, 85]) {
      const plan = (await tr.activePlan()) ?? (await tr.ensurePlan(input()))
      const s = await tr.startSession(plan, plan.days[0].key)
      const k = s.items.findIndex((i) => i.exerciseId === 'bb_squat')
      await tr.logSet(s.id, k, { weightKg: w, reps: 10 })
      await tr.finishSession(s.id, { effort: 'ok', pain: false, note: '' })
      await new Promise((r) => setTimeout(r, 5))
    }
    const h = await tr.exerciseHistory('bb_squat')
    expect(h.map((x) => x.sets[0].weightKg)).toEqual([85, 80])
  })
  it('تمرين وزن الجسم لا يخزن وزنًا', async () => {
    const plan = await tr.createPlan(tr.planInput({ ...profile, gymType: 'bodyweight' }, 'muscle', new Date('2026-12-18')))
    const s = await tr.startSession(plan, plan.days[0].key)
    const k = s.items.findIndex((i) => i.exerciseId === 'pushup')
    const set = await tr.logSet(s.id, k, { weightKg: 20, reps: 15 })
    expect(set.weightKg).toBeNull()
  })
})
