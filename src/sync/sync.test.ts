import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { NadiyDB, _useDb, db } from '../db/db'
import * as repo from '../db/repo'
import * as nu from '../db/nutrition'
import { MemoryRemote, openConflicts, restoreOther, syncNow } from './sync'

let n = 0
const A = () => new NadiyDB('sa-' + n++)
let remote: MemoryRemote
let devA: NadiyDB, devB: NadiyDB
beforeEach(() => { remote = new MemoryRemote(); devA = A(); devB = A() })
const on = (d: NadiyDB) => _useDb(d)
const m = (date: string, weightKg: number) => ({ date, weightKg, waistCm: null, chestCm: null, armCm: null, hipCm: null, thighCm: null, note: '' })
const wait = () => new Promise((r) => setTimeout(r, 5))

describe('المزامنة بين جهازين', () => {
  it('ما يُسجَّل على جهاز يظهر على الآخر', async () => {
    on(devA); await repo.addMeasurement(m('2026-12-18', 80)); await nu.logFood('2026-12-18', 'lunch', 'usda-15075', 150)
    const r = await syncNow(remote)
    expect(r.pushed).toBe(2)
    on(devB); await syncNow(remote)
    expect((await repo.listMeasurements())[0].weightKg).toBe(80)
    expect(await nu.dayLogs('2026-12-18')).toHaveLength(1)
  })
  it('المزامنة الثانية لا تعيد رفع ما لم يتغير', async () => {
    on(devA); await repo.addMeasurement(m('2026-12-18', 80)); await syncNow(remote); await wait()
    const r = await syncNow(remote) // قد يسحب صدى ما رفعه (آمن ولا يُعاد رفعه)
    expect(r.pushed).toBe(0); expect(r.conflicts).toBe(0)
    const r3 = await syncNow(remote)
    expect(r3.pulled).toBe(0); expect(r3.pushed).toBe(0)
  })
  it('الحذف الناعم ينتقل بين الأجهزة', async () => {
    on(devA); const id = await repo.addMeasurement(m('2026-12-18', 80)); await syncNow(remote)
    on(devB); await syncNow(remote); await wait(); await repo.deleteMeasurement(id); await syncNow(remote)
    on(devA); await syncNow(remote)
    expect(await repo.listMeasurements()).toHaveLength(0)
    expect((await db.measurements.get(id))!.deletedAt).not.toBeNull()
  })
  it('التعارض: الأحدث يفوز والنسخة الأخرى محفوظة ويمكن استعادتها', async () => {
    on(devA); const id = await repo.addMeasurement(m('2026-12-18', 80)); await syncNow(remote)
    on(devB); await syncNow(remote)
    await wait(); on(devA); await repo.updateMeasurement(id, { weightKg: 81 })
    await wait(); on(devB); await repo.updateMeasurement(id, { weightKg: 82 }) // الأحدث
    on(devA); await syncNow(remote) // A يرفع 81
    on(devB); const r = await syncNow(remote) // B يجد تعارضًا: 82 أحدث فيبقى
    expect(r.conflicts).toBe(1)
    expect((await db.measurements.get(id))!.weightKg).toBe(82)
    const [c] = await openConflicts()
    expect(c.kept).toBe('local'); expect((c.otherData as { weightKg: number }).weightKg).toBe(81)
    await restoreOther(c.id)
    expect((await db.measurements.get(id))!.weightKg).toBe(81)
    expect(await openConflicts()).toHaveLength(0)
    await syncNow(remote); on(devA); await syncNow(remote)
    expect((await db.measurements.get(id))!.weightKg).toBe(81)
  })
  it('تعارض يفوز فيه الخادم: النسخة المحلية لا تضيع', async () => {
    on(devA); const id = await repo.addMeasurement(m('2026-12-18', 80)); await syncNow(remote)
    on(devB); await syncNow(remote)
    await wait(); on(devB); await repo.updateMeasurement(id, { weightKg: 79 })
    await wait(); on(devA); await repo.updateMeasurement(id, { weightKg: 83 }); await syncNow(remote)
    on(devB); await syncNow(remote)
    expect((await db.measurements.get(id))!.weightKg).toBe(83)
    expect(((await openConflicts())[0].otherData as { weightKg: number }).weightKg).toBe(79)
  })
  it('العمل دون إنترنت: التغييرات تبقى وتُرفع لاحقًا عند نجاح الاتصال', async () => {
    on(devA)
    const bad = { pull: async () => { throw new Error('offline') }, push: async () => {}, removeTable: async () => {} }
    await repo.addMeasurement(m('2026-12-18', 80))
    await expect(syncNow(bad)).rejects.toThrow('offline')
    expect(await repo.listMeasurements()).toHaveLength(1)
    const r = await syncNow(remote)
    expect(r.pushed).toBe(1)
  })
  it('المفضلة والتوقف تنتقل كحذف ناعم', async () => {
    on(devA); await nu.toggleFavorite('usda-15075'); await syncNow(remote)
    on(devB); await syncNow(remote); expect((await nu.favoriteIds()).has('usda-15075')).toBe(true)
    await wait(); await nu.toggleFavorite('usda-15075'); await syncNow(remote)
    on(devA); await syncNow(remote); expect((await nu.favoriteIds()).size).toBe(0)
  })
})
