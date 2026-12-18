import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { NadiyDB, _useDb } from './db'
import * as repo from './repo'

let n = 0
beforeEach(() => {
  _useDb(new NadiyDB('test-' + n++))
})

const m = (date: string, weightKg: number) => ({
  date, weightKg, waistCm: null, chestCm: null, armCm: null, hipCm: null, thighCm: null, note: '',
})

const profile = {
  name: 'علي', birthDate: '2005-01-01', sex: 'male' as const, heightCm: 175,
  experience: 'beginner' as const, trainingDays: 4, activity: 'moderate' as const,
  gymType: 'full_gym' as const, equipment: [], avatar: null,
}

describe('repo', () => {
  it('الملف الشخصي: يحفظ ويحدّث مع بقاء createdAt', async () => {
    await repo.saveProfile(profile)
    const a = await repo.getProfile()
    await new Promise((r) => setTimeout(r, 5))
    await repo.saveProfile({ ...profile, heightCm: 176 })
    const b = await repo.getProfile()
    expect(b?.heightCm).toBe(176)
    expect(b?.createdAt).toBe(a?.createdAt)
    expect(b!.updatedAt > a!.updatedAt).toBe(true)
  })

  it('القياسات: الجديد لا يحذف القديم والترتيب من الأحدث', async () => {
    await repo.addMeasurement(m('2026-12-01', 80))
    await repo.addMeasurement(m('2026-12-10', 79))
    const list = await repo.listMeasurements()
    expect(list.map((x) => x.weightKg)).toEqual([79, 80])
    expect((await repo.latestMeasurement())?.weightKg).toBe(79)
  })

  it('الحذف ناعم ويبقى السجل في التصدير', async () => {
    const id = await repo.addMeasurement(m('2026-12-01', 80))
    await repo.deleteMeasurement(id)
    expect(await repo.listMeasurements()).toHaveLength(0)
    const ex = await repo.exportAll()
    expect(ex.measurements).toHaveLength(1)
    expect(ex.measurements[0].deletedAt).not.toBeNull()
  })

  it('تعديل قياس', async () => {
    const id = await repo.addMeasurement(m('2026-12-01', 80))
    await repo.updateMeasurement(id, { weightKg: 81 })
    expect((await repo.latestMeasurement())?.weightKg).toBe(81)
  })

  it('الهدف الجديد يؤرشف السابق ويحفظ وزن البداية', async () => {
    await repo.addMeasurement(m('2026-12-01', 80))
    await repo.setGoal({ type: 'cut', targetWeightKg: 75, note: '' })
    await repo.setGoal({ type: 'muscle', targetWeightKg: null, note: '' })
    const active = await repo.activeGoal()
    expect(active?.type).toBe('muscle')
    expect(active?.startWeightKg).toBe(80)
    const hist = await repo.goalHistory()
    expect(hist).toHaveLength(2)
    expect(hist.filter((g) => g.status === 'active')).toHaveLength(1)
  })

  it('مسح كل البيانات', async () => {
    await repo.saveProfile(profile)
    await repo.addMeasurement(m('2026-12-01', 80))
    await repo.wipeAll()
    expect(await repo.getProfile()).toBeUndefined()
    expect(await repo.listMeasurements()).toHaveLength(0)
  })

  it('الإعدادات', async () => {
    expect(await repo.getSetting('theme', 'dark')).toBe('dark')
    await repo.setSetting('theme', 'light')
    expect(await repo.getSetting('theme', 'dark')).toBe('light')
  })
})
