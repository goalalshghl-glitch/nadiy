import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { NadiyDB, _useDb, db, type Profile } from './db'
import * as pr from './progress'
import * as tr from './training'

let n = 0
beforeEach(() => { _useDb(new NadiyDB('pr-' + n++)) })
const profile: Profile = { id: 'me', name: 'علي', birthDate: '2000-01-01', sex: 'male', heightCm: 175, experience: 'intermediate', trainingDays: 3, activity: 'moderate', gymType: 'full_gym', equipment: [], avatar: null, createdAt: '2026-12-01T10:00:00Z', updatedAt: '' }

describe('الالتزام والتوقف', () => {
  it('الإعداد الافتراضي: الهدف = الأيام × 12 أسبوعًا', async () => {
    const c = await pr.getCommitment(profile)
    expect(c.targetDays).toBe(36); expect(c.weekdays).toEqual([0, 2, 4])
  })
  it('تعديل الإعداد يُسجَّل في السجل ويرفض القيم الخاطئة', async () => {
    await pr.updateCommitment(profile, { targetDays: 90 }, 'هدف 90 يوم')
    const c = await pr.getCommitment(profile)
    expect(c.targetDays).toBe(90); expect(c.history).toHaveLength(1)
    await expect(pr.updateCommitment(profile, { targetDays: 0 }, 'x')).rejects.toThrow()
    await expect(pr.updateCommitment(profile, { weekdays: [] }, 'x')).rejects.toThrow()
  })
  it('إيقاف واستئناف: لا يمكن الإيقاف مرتين، والاستئناف في نفس اليوم يلغي التوقف', async () => {
    await pr.pausePlan('سفر')
    await expect(pr.pausePlan('x')).rejects.toThrow()
    expect((await pr.commitmentNow(profile)).result.isPaused).toBe(true)
    await pr.resumePlan()
    expect(await pr.activePause()).toBeUndefined()
    expect(await pr.listPauses()).toHaveLength(0)
  })
  it('أيام التدريب من الجلسات المنجزة فقط (لا تُعدَّل يدويًا)', async () => {
    const plan = await tr.ensurePlan(tr.planInput(profile, 'muscle'))
    const s = await tr.startSession(plan, plan.days[0].key)
    await tr.logSet(s.id, 1, { weightKg: 60, reps: 10 })
    await tr.finishSession(s.id, { effort: 'ok', pain: false, note: '' })
    expect((await pr.commitmentNow(profile)).result.trained).toBe(1)
  })
})

describe('الصور والإحصائيات', () => {
  it('الصور: تحقق ثم حذف ناعم يمسح البيانات', async () => {
    await expect(pr.addPhoto('2026-12-18', 'front', 'not-an-image')).rejects.toThrow()
    await pr.addPhoto('2026-12-18', 'front', 'data:image/jpeg;base64,AAAA')
    const [p] = await pr.listPhotos()
    await pr.deletePhoto(p.id)
    expect(await pr.listPhotos()).toHaveLength(0)
    expect((await db.photos.get(p.id))!.dataUrl).toBe('')
  })
  it('مجموعات العضلات وسجل الأوزان من الجلسات الحقيقية', async () => {
    const plan = await tr.ensurePlan(tr.planInput(profile, 'muscle'))
    const s = await tr.startSession(plan, plan.days[0].key)
    const k = s.items.findIndex((i) => i.exerciseId === 'bb_squat')
    await tr.logSet(s.id, k, { weightKg: 100, reps: 8 }); await tr.logSet(s.id, k, { weightKg: 105, reps: 6 })
    await tr.finishSession(s.id, { effort: 'ok', pain: false, note: '' })
    const ms = await pr.muscleSets('2000-01-01', '2100-01-01')
    expect(ms.quads).toBe(2); expect(ms.adductors).toBe(1)
    expect(await pr.exerciseProgress('bb_squat')).toEqual([{ date: s.date, v: 105, reps: 6 }])
    const r = await pr.sessionsInRange('2000-01-01', '2100-01-01')
    expect(r.sessions).toBe(1); expect(r.volume).toBe(100 * 8 + 105 * 6)
  })
})
