import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { NadiyDB, _useDb, type Profile } from '../db/db'
import * as repo from '../db/repo'
import { buildContext, localAnswer, ungroundedNumbers } from './coach'

let n = 0
beforeEach(() => _useDb(new NadiyDB('co-' + n++)))
const p: Profile = { id: 'me', name: 'علي', birthDate: '1996-06-01', sex: 'male', heightCm: 180, experience: 'beginner', trainingDays: 3, activity: 'moderate', gymType: 'full_gym', equipment: [], avatar: null, createdAt: '2026-12-01T00:00:00Z', updatedAt: '' }

describe('المساعد', () => {
  it('فحص الإسناد: يكتشف الأرقام المخترعة ويتجاهل الموجودة والصغيرة', () => {
    const ctx = { nutritionPlan: { kcal: 2850, proteinG: 112 } }
    expect(ungroundedNumbers('هدفك 2850 سعرة و112 جم بروتين، كل 3 وجبات', ctx)).toEqual([])
    expect(ungroundedNumbers('تحتاج ٣٢٠٠ سعرة و150 جم', ctx)).toEqual(['3200', '150'])
  })
  it('السياق يحتوي أرقام المحرك والمراجع', async () => {
    await repo.addMeasurement({ date: repo.today(), weightKg: 80, waistCm: null, chestCm: null, armCm: null, hipCm: null, thighCm: null, note: '' })
    await repo.setGoal({ type: 'maintain', targetWeightKg: null, note: '' })
    const c = await buildContext(p)
    expect('kcal' in c.nutritionPlan && c.nutritionPlan.kcal).toBe(2850)
    expect(c.references.length).toBeGreaterThan(10)
    const a = localAnswer('nutrition', c)
    expect(a).toContain('2850'); expect(ungroundedNumbers(a, c)).toEqual([])
  })
  it('الإجابات المحلية لا تخترع أرقامًا', async () => {
    await repo.addMeasurement({ date: repo.today(), weightKg: 80, waistCm: null, chestCm: null, armCm: null, hipCm: null, thighCm: null, note: '' })
    const c = await buildContext(p)
    for (const i of ['nutrition', 'workout', 'commitment', 'progress'] as const) expect(ungroundedNumbers(localAnswer(i, c), c), i).toEqual([])
  })
  it('بدون بيانات كافية يقول ذلك صراحة', async () => {
    const c = await buildContext({ ...p, sex: null })
    expect(localAnswer('nutrition', c)).toContain('لا أستطيع')
    expect(localAnswer('progress', c)).toContain('سجّل وزنك')
  })
})
