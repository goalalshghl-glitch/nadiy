// الباركود عبر Open Food Facts (قاعدة مفتوحة يحررها المجتمع — قيم الملصق، تُعلَّم «تقديري» ويُنصح بالتحقق).
// يحتاج إنترنت أول مرة فقط: المنتج يُحفظ محليًا كطعام خاص ويعمل بعدها دون اتصال.
import { db } from '../db/db'
import { validateFood } from '../db/nutrition'

export interface OffProduct { code: string; name: string; kcal: number; p: number; c: number; f: number; servingG: number | null }

export function validBarcode(code: string): boolean {
  const s = code.replace(/\s/g, '')
  if (!/^\d{8}$|^\d{12,14}$/.test(s)) return false
  // رقم التحقق GS1
  const d = s.split('').map(Number)
  const check = d.pop()!
  const sum = d.reverse().reduce((a, x, i) => a + x * (i % 2 === 0 ? 3 : 1), 0)
  return (10 - (sum % 10)) % 10 === check
}

/** تحويل استجابة Open Food Facts v2 إلى قيم لكل 100 جم — يرفض الناقص أو غير المنطقي */
export function parseOff(code: string, json: unknown): OffProduct | null {
  const j = json as { status?: number; product?: { product_name?: string; product_name_ar?: string; brands?: string; serving_quantity?: number | string; nutriments?: Record<string, number | string> } }
  if (!j || j.status !== 1 || !j.product?.nutriments) return null
  const n = j.product.nutriments
  const num = (k: string) => { const v = Number(n[k]); return Number.isFinite(v) ? v : null }
  let kcal = num('energy-kcal_100g')
  if (kcal == null) { const kj = num('energy-kj_100g') ?? num('energy_100g'); if (kj != null) kcal = Math.round(kj / 4.184) }
  const p = num('proteins_100g'), c = num('carbohydrates_100g'), f = num('fat_100g')
  if (kcal == null || p == null || c == null || f == null) return null
  const name = (j.product.product_name_ar || j.product.product_name || '').trim()
  const brand = (j.product.brands || '').split(',')[0].trim()
  const product = { code, name: [name || 'منتج', brand].filter(Boolean).join(' — ').slice(0, 80), kcal: Math.round(kcal), p, c, f, servingG: Number(j.product.serving_quantity) > 0 ? Number(j.product.serving_quantity) : null }
  if (validateFood({ ar: product.name, kcal: product.kcal, p, c, f })) return null
  return product
}

export async function lookupBarcode(code: string, fetcher: typeof fetch = fetch): Promise<{ foodId: string; cached: boolean } | { error: string }> {
  const s = code.replace(/\s/g, '')
  if (!validBarcode(s)) return { error: 'رقم الباركود غير صحيح' }
  const id = 'off-' + s
  if (await db.customFoods.get(id)) return { foodId: id, cached: true }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return { error: 'البحث عن منتج جديد يحتاج إنترنت' }
  try {
    const r = await fetcher(`https://world.openfoodfacts.org/api/v2/product/${s}.json?fields=product_name,product_name_ar,brands,serving_quantity,nutriments`)
    if (r.status === 404) return { error: 'المنتج غير موجود في قاعدة Open Food Facts. أضفه من الملصق.' }
    if (!r.ok) return { error: 'تعذّر الاتصال بقاعدة المنتجات' }
    const prod = parseOff(s, await r.json())
    if (!prod) return { error: 'بيانات المنتج ناقصة أو غير منطقية. أضفه من الملصق.' }
    const t = new Date().toISOString()
    await db.customFoods.put({ id, ar: prod.name, en: '', cat: 'custom', kcal: prod.kcal, p: prod.p, c: prod.c, f: prod.f, fiber: null, portions: prod.servingG ? [{ label: 'حصة الملصق', g: prod.servingG }] : [], source: 'user', createdAt: t, updatedAt: t, deletedAt: null })
    return { foodId: id, cached: false }
  } catch {
    return { error: 'تعذّر الاتصال بقاعدة المنتجات' }
  }
}

/** هل يدعم المتصفح قراءة الباركود بالكاميرا؟ (Chrome على Android) */
export const cameraScanSupported = () => typeof window !== 'undefined' && 'BarcodeDetector' in window && !!navigator.mediaDevices?.getUserMedia
