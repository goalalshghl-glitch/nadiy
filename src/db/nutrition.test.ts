import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { NadiyDB, _useDb, db, type Profile } from './db'
import * as nu from './nutrition'
import * as repo from './repo'
import { USDA_FOODS } from '../nutrition/foods.data'

let n = 0
beforeEach(() => { _useDb(new NadiyDB('nu-' + n++)) })
const D = '2026-12-18'

describe('قاعدة الأطعمة', () => {
  it('كل الأطعمة لها قيم كاملة ومنطقية ومعرف USDA', () => {
    expect(USDA_FOODS.length).toBeGreaterThanOrEqual(80)
    for (const f of USDA_FOODS) {
      expect(f.id).toMatch(/^usda-\d+$/)
      for (const v of [f.kcal, f.p, f.c, f.f]) expect(v).not.toBeNull()
      expect(f.p! + f.c! + f.f!).toBeLessThanOrEqual(100.5)
      // اتساق الطاقة: 4/4/9 ضمن هامش واسع (الألياف والكحول وطرق Atwater)
      const est = f.p! * 4 + f.c! * 4 + f.f! * 9
      if (f.kcal! > 50) expect(Math.abs(est - f.kcal!) / f.kcal!, f.ar).toBeLessThan(0.2)
    }
  })
  it('البحث يتجاهل الهمزات والتاء المربوطة', async () => {
    const all = await nu.allFoods()
    expect(nu.searchFoods(all, 'دجاج').length).toBeGreaterThan(0)
    expect(nu.searchFoods(all, 'اناناس')[0].ar).toBe('أناناس')
    expect(nu.searchFoods(all, 'chicken').length).toBeGreaterThan(0)
  })
  it('طعام مخصص: التحقق ثم الحفظ كتقديري', async () => {
    await expect(nu.addCustomFood({ ar: 'x', kcal: 100, p: 60, c: 50, f: 10, portionG: null })).rejects.toThrow()
    const id = await nu.addCustomFood({ ar: 'لبنة', kcal: 160, p: 6, c: 4, f: 13, portionG: 30 })
    const row = await nu.logFood(D, 'breakfast', id, 30)
    expect(row.estimated).toBe(true); expect(row.kcal).toBe(48)
  })
})

describe('السجل اليومي', () => {
  it('تسجيل وتعديل وحذف ناعم مع المجموع', async () => {
    const a = await nu.logFood(D, 'lunch', 'usda-15075', 150) // صدر دجاج
    await nu.logFood(D, 'lunch', 'usda-12706', 200) // أرز
    let t = nu.totals(await nu.dayLogs(D))
    expect(t.kcal).toBe(248 + 260); expect(t.p).toBe(Math.round(46.5 + 5.4))
    await nu.updateLogGrams(a.id, 100)
    t = nu.totals(await nu.dayLogs(D)); expect(t.kcal).toBe(165 + 260)
    await nu.deleteLog(a.id)
    expect(await nu.dayLogs(D)).toHaveLength(1)
    expect((await db.foodLogs.get(a.id))!.deletedAt).not.toBeNull()
    expect(a.estimated).toBe(false)
  })
  it('رفض الكميات غير الصالحة', async () => {
    await expect(nu.logFood(D, 'lunch', 'usda-15075', 0)).rejects.toThrow()
    await expect(nu.logFood(D, 'lunch', 'usda-15075', 5000)).rejects.toThrow()
    await expect(nu.logFood(D, 'lunch', 'nope', 100)).rejects.toThrow()
  })
  it('تكرار وجبة سابقة', async () => {
    await nu.logFood('2026-12-16', 'breakfast', 'usda-14951', 100)
    await nu.logFood('2026-12-17', 'breakfast', 'usda-12019', 48)
    await nu.logFood('2026-12-17', 'breakfast', 'usda-14929', 244)
    expect(await nu.copyLastMeal(D, 'breakfast')).toBe(2)
    expect((await nu.dayLogs(D)).map((x) => x.foodId).sort()).toEqual(['usda-12019', 'usda-14929'])
  })
  it('الوجبات المحفوظة والمفضلة والأخيرة', async () => {
    await nu.logFood(D, 'dinner', 'usda-16931', 100)
    const id = await nu.saveMeal('عشاء خفيف', D, 'dinner')
    await nu.logSavedMeal(id, '2026-12-19', 'dinner')
    expect(await nu.dayLogs('2026-12-19')).toHaveLength(1)
    await nu.toggleFavorite('usda-16931'); expect((await nu.favoriteIds()).has('usda-16931')).toBe(true)
    await nu.toggleFavorite('usda-16931'); expect((await nu.favoriteIds()).size).toBe(0)
    expect(await nu.recentFoodIds()).toContain('usda-16931')
  })
  it('الماء لا ينزل تحت الصفر', async () => {
    await nu.addWater(D, 250); await nu.addWater(D, -500)
    expect(await nu.waterFor(D)).toBe(0)
  })
})

describe('لقطات الخطة', () => {
  const p: Profile = { id: 'me', name: 'علي', birthDate: '1996-06-01', sex: 'male', heightCm: 180, experience: 'beginner', trainingDays: 3, activity: 'moderate', gymType: 'full_gym', equipment: [], avatar: null, createdAt: '', updatedAt: '' }
  it('تُحفظ لقطة جديدة فقط عند تغيّر المدخلات', async () => {
    await repo.addMeasurement({ date: D, weightKg: 80, waistCm: null, chestCm: null, armCm: null, hipCm: null, thighCm: null, note: '' })
    await nu.currentPlan(p, 'maintain'); await nu.currentPlan(p, 'maintain')
    expect(await nu.planHistory()).toHaveLength(1)
    await nu.currentPlan(p, 'cut')
    const h = await nu.planHistory()
    expect(h).toHaveLength(2); expect(h[0].plan.kcal).toBe(2410)
  })
})
