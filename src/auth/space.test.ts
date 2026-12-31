import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { NadiyDB, db } from '../db/db'
import * as repo from '../db/repo'
import * as pr from '../db/progress'
import { MemoryRemote, allowPhotos, stopPhotos, syncNow } from '../sync/sync'
import { GUEST, GUEST_DB, adoptGuest, dbNameFor, guestHasData, mustReload, openSpace, storedUser } from './space'

const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222'
const m = (weightKg: number) => ({ date: '2026-12-31', weightKg, waistCm: null, chestCm: null, armCm: null, hipCm: null, thighCm: null, note: '' })
const prof = (name: string) => ({ name, birthDate: '2000-01-01', sex: 'male', heightCm: 175, experience: 'beginner', trainingDays: 3, activity: 'moderate', gymType: 'full_gym', equipment: [], avatar: null }) as never

beforeEach(async () => { for (const s of [GUEST, A, B]) { openSpace(s); await Promise.all(db.tables.map((t) => t.clear())) } })

describe('فصل الحسابات على نفس الجهاز', () => {
  it('حسابان وزائر: لا يرى أحد بيانات غيره', async () => {
    for (const [s, w] of [[GUEST, 60], [A, 80], [B, 95]] as const) { openSpace(s); await repo.saveProfile(prof(s)); await repo.addMeasurement(m(w)) }
    for (const [s, w] of [[GUEST, 60], [A, 80], [B, 95]] as const) {
      openSpace(s)
      expect((await repo.getProfile())!.name).toBe(s)
      expect((await repo.listMeasurements()).map((x) => x.weightKg)).toEqual([w])
      expect(JSON.stringify(await repo.exportAll())).not.toContain(s === A ? B : A)
    }
  })
  it('مزامنة B لا ترفع شيئًا من A', async () => {
    openSpace(A); await repo.addMeasurement(m(80)); const ra = new MemoryRemote(); await syncNow(ra)
    openSpace(B); const rb = new MemoryRemote(); expect((await syncNow(rb)).pushed).toBe(0)
    expect(ra.rows.size).toBe(1); expect(rb.rows.size).toBe(0)
  })
  it('معرّف غير صالح مرفوض', () => { expect(() => dbNameFor('x')).toThrow(); expect(dbNameFor(A)).not.toBe(dbNameFor(B)); expect(dbNameFor(GUEST)).toBe(GUEST_DB) })
  it('قراءة صاحب الجلسة وقرار إعادة التحميل', () => {
    expect(storedUser(JSON.stringify({ user: { id: A, email: 'a@x' } }))).toEqual({ id: A, email: 'a@x' })
    for (const bad of [null, '', '{', '{"user":{"id":"../x"}}']) expect(storedUser(bad)).toBeNull()
    expect(mustReload('SIGNED_IN', B, A)).toBe(true); expect(mustReload('TOKEN_REFRESHED', A, A)).toBe(false)
    expect(mustReload('SIGNED_OUT', null, A)).toBe(true); expect(mustReload('INITIAL_SESSION', null, A)).toBe(false); expect(mustReload('SIGNED_OUT', null, GUEST)).toBe(false)
  })
})

describe('نقل بيانات الزائر', () => {
  it('تنتقل كلها وتُرفع ولو سبقتها مزامنة، ولا يبقى منها شيء للزائر', async () => {
    openSpace(GUEST); await repo.saveProfile(prof('g')); await repo.addMeasurement(m(70))
    await new Promise((r) => setTimeout(r, 5))
    openSpace(A); const r = new MemoryRemote(); await syncNow(r)
    expect(await guestHasData()).toBe(true)
    await adoptGuest()
    expect((await repo.getProfile())!.name).toBe('g')
    expect((await syncNow(r)).pushed).toBe(2)
    expect(await guestHasData()).toBe(false)
    const g = new NadiyDB(GUEST_DB); expect(await g.measurements.count()).toBe(0); g.close()
  })
  it('لا تُنقل فوق حساب فيه بيانات', async () => {
    openSpace(GUEST); await repo.saveProfile(prof('g')); openSpace(A); await repo.saveProfile(prof('a'))
    await expect(adoptGuest()).rejects.toThrow(); expect((await repo.getProfile())!.name).toBe('a'); expect(await guestHasData()).toBe(true)
  })
})

describe('صور التقدم', () => {
  it('لا تُرفع إلا بموافقة، والإيقاف يحذفها من الخادم وتبقى على الجهاز', async () => {
    openSpace(A); const r = new MemoryRemote()
    await db.photos.add({ id: 'p1', date: '2026-12-01', pose: 'front', dataUrl: 'data:x', note: '', createdAt: '2026-12-01', updatedAt: '2026-12-01', deletedAt: null } as never)
    await syncNow(r); expect(r.rows.size).toBe(0)
    await allowPhotos(); await syncNow(r); expect(r.rows.size).toBe(1)
    expect((await syncNow(r)).pushed).toBe(0)
    await stopPhotos(r); await syncNow(r); expect(r.rows.size).toBe(0); expect(await pr.listPhotos()).toHaveLength(1)
  })
})
