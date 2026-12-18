// طبقة بيانات التغذية: السجل اليومي، الأطعمة الخاصة، الوجبات المحفوظة، المفضلة، الماء، لقطات الخطة.
import { db, type FoodLog, type MealKey, type Profile, type SavedMeal } from './db'
import { latestMeasurement, today } from './repo'
import { computeNutrition, macrosFor, type NutritionPlan } from '../engine/nutrition'
import type { GoalType } from '../engine/goals'
import { USDA_FOODS } from '../nutrition/foods.data'
import type { Food } from '../nutrition/types'

const now = () => new Date().toISOString()
const uuid = () => crypto.randomUUID()

// ---------- الأطعمة ----------
const BUILTIN = new Map(USDA_FOODS.map((f) => [f.id, { ...f, source: 'usda' as const }]))

export async function allFoods(): Promise<Food[]> {
  const custom = (await db.customFoods.toArray()).filter((f) => !f.deletedAt)
  return [...custom, ...BUILTIN.values()]
}

export async function getFood(id: string): Promise<Food | undefined> {
  return BUILTIN.get(id) ?? (await db.customFoods.get(id))
}

const norm = (s: string) => s.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ًٌٍَُِّْ]/g, '')
export function searchFoods(foods: Food[], q: string): Food[] {
  const s = norm(q.trim())
  if (!s) return foods
  const words = s.split(/\s+/)
  return foods
    .map((f) => ({ f, t: norm(f.ar + ' ' + f.en) }))
    .filter(({ t }) => words.every((w) => t.includes(w)))
    .sort((a, b) => Number(!norm(a.f.ar).startsWith(s)) - Number(!norm(b.f.ar).startsWith(s)))
    .map(({ f }) => f)
}

export function validateFood(f: { ar: string; kcal: number | null; p: number | null; c: number | null; f: number | null }): string | null {
  if (!f.ar.trim()) return 'اكتب اسم الطعام'
  for (const [k, v, max] of [['السعرات', f.kcal, 900], ['البروتين', f.p, 100], ['الكربوهيدرات', f.c, 100], ['الدهون', f.f, 100]] as const)
    if (v == null || !Number.isFinite(v) || v < 0 || v > max) return `قيمة ${k} لكل 100 جم غير صالحة`
  if ((f.p ?? 0) + (f.c ?? 0) + (f.f ?? 0) > 100) return 'مجموع البروتين والكربوهيدرات والدهون لا يتجاوز 100 جم لكل 100 جم'
  return null
}

export async function addCustomFood(f: { ar: string; kcal: number; p: number; c: number; f: number; portionG: number | null }): Promise<string> {
  const err = validateFood(f)
  if (err) throw new Error(err)
  const t = now()
  const id = 'user-' + uuid()
  await db.customFoods.add({ id, ar: f.ar.trim(), en: '', cat: 'custom', kcal: f.kcal, p: f.p, c: f.c, f: f.f, fiber: null, portions: f.portionG ? [{ label: 'حصة', g: f.portionG }] : [], source: 'user', createdAt: t, updatedAt: t, deletedAt: null })
  return id
}

export async function toggleFavorite(foodId: string) {
  const f = await db.favorites.get(foodId)
  const t = now()
  if (f && !f.deletedAt) await db.favorites.update(foodId, { deletedAt: t, updatedAt: t })
  else await db.favorites.put({ foodId, createdAt: f?.createdAt ?? t, updatedAt: t, deletedAt: null })
}
export async function favoriteIds(): Promise<Set<string>> {
  return new Set((await db.favorites.toArray()).filter((x) => !x.deletedAt).map((x) => x.foodId))
}

// ---------- السجل اليومي ----------
export function validateGrams(g: number | null): string | null {
  if (g == null || !Number.isFinite(g) || g <= 0) return 'أدخل الكمية بالجرام'
  if (g > 3000) return 'الكمية كبيرة جدًا'
  return null
}

export async function logFood(date: string, meal: MealKey, foodId: string, grams: number): Promise<FoodLog> {
  const err = validateGrams(grams)
  if (err) throw new Error(err)
  const food = await getFood(foodId)
  if (!food) throw new Error('الطعام غير موجود')
  const m = macrosFor(food, grams)
  const t = now()
  const row: FoodLog = { id: uuid(), date, meal, foodId, name: food.ar, grams: Math.round(grams * 10) / 10, ...m, estimated: food.source === 'user' || food.kcal == null, createdAt: t, updatedAt: t, deletedAt: null }
  await db.foodLogs.add(row)
  return row
}

export async function updateLogGrams(id: string, grams: number) {
  const err = validateGrams(grams)
  if (err) throw new Error(err)
  const row = await db.foodLogs.get(id)
  if (!row) return
  const food = await getFood(row.foodId)
  const m = food ? macrosFor(food, grams) : { kcal: Math.round((row.kcal / row.grams) * grams), p: (row.p / row.grams) * grams, c: (row.c / row.grams) * grams, f: (row.f / row.grams) * grams }
  await db.foodLogs.update(id, { grams, ...m, updatedAt: now() })
}

export async function deleteLog(id: string) {
  const t = now()
  await db.foodLogs.update(id, { deletedAt: t, updatedAt: t })
}

export async function dayLogs(date: string): Promise<FoodLog[]> {
  return (await db.foodLogs.where('date').equals(date).toArray()).filter((x) => !x.deletedAt).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export function totals(rows: { kcal: number; p: number; c: number; f: number }[]) {
  const t = rows.reduce((a, x) => ({ kcal: a.kcal + x.kcal, p: a.p + x.p, c: a.c + x.c, f: a.f + x.f }), { kcal: 0, p: 0, c: 0, f: 0 })
  return { kcal: Math.round(t.kcal), p: Math.round(t.p), c: Math.round(t.c), f: Math.round(t.f) }
}

export async function recentFoodIds(limit = 12): Promise<string[]> {
  const rows = (await db.foodLogs.orderBy('createdAt').reverse().limit(200).toArray()).filter((x) => !x.deletedAt)
  return [...new Set(rows.map((x) => x.foodId))].slice(0, limit)
}

/** تكرار وجبة من يوم سابق (آخر يوم فيه نفس الوجبة) */
export async function copyLastMeal(date: string, meal: MealKey): Promise<number> {
  const prev = (await db.foodLogs.toArray()).filter((x) => !x.deletedAt && x.meal === meal && x.date < date).sort((a, b) => b.date.localeCompare(a.date))
  if (!prev.length) return 0
  const d = prev[0].date
  const items = prev.filter((x) => x.date === d)
  for (const it of items) await logFood(date, meal, it.foodId, it.grams).catch(() => null)
  return items.length
}

// ---------- الوجبات المحفوظة ----------
export async function saveMeal(name: string, date: string, meal: MealKey): Promise<string> {
  const items = (await dayLogs(date)).filter((x) => x.meal === meal).map((x) => ({ foodId: x.foodId, grams: x.grams }))
  if (!items.length) throw new Error('الوجبة فارغة')
  if (!name.trim()) throw new Error('اكتب اسمًا للوجبة')
  const t = now()
  const id = uuid()
  await db.savedMeals.add({ id, name: name.trim().slice(0, 60), items, createdAt: t, updatedAt: t, deletedAt: null })
  return id
}
export async function savedMeals(): Promise<SavedMeal[]> {
  return (await db.savedMeals.toArray()).filter((x) => !x.deletedAt).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}
export async function logSavedMeal(id: string, date: string, meal: MealKey) {
  const m = await db.savedMeals.get(id)
  if (!m) throw new Error('الوجبة غير موجودة')
  for (const it of m.items) await logFood(date, meal, it.foodId, it.grams)
}
export async function deleteSavedMeal(id: string) {
  const t = now()
  await db.savedMeals.update(id, { deletedAt: t, updatedAt: t })
}

// ---------- الماء ----------
export async function addWater(date: string, ml: number) {
  const cur = (await db.water.get(date))?.ml ?? 0
  await db.water.put({ date, ml: Math.max(0, Math.min(10000, cur + ml)), updatedAt: now() })
}
export async function waterFor(date: string) {
  return (await db.water.get(date))?.ml ?? 0
}

// ---------- الخطة: حساب + لقطة محفوظة عند تغيّر المدخلات ----------
export async function currentPlan(p: Profile, goal: GoalType | null): Promise<{ plan: NutritionPlan; weightKg: number | null; snapshotAt: string }> {
  const last = await latestMeasurement()
  const input = { birthDate: p.birthDate, sex: p.sex, heightCm: p.heightCm, weightKg: last?.weightKg ?? null, activity: p.activity, goal }
  const plan = computeNutrition(input)
  const hash = JSON.stringify(input)
  const prev = (await db.nutritionPlans.orderBy('createdAt').reverse().limit(1).toArray())[0]
  if (!prev || prev.hash !== hash) {
    const t = now()
    await db.nutritionPlans.add({ id: uuid(), date: today(), weightKg: input.weightKg, plan, hash, createdAt: t })
    return { plan, weightKg: input.weightKg, snapshotAt: t }
  }
  return { plan, weightKg: prev.weightKg, snapshotAt: prev.createdAt }
}

export async function planHistory() {
  return db.nutritionPlans.orderBy('createdAt').reverse().toArray()
}
