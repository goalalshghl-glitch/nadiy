import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { NadiyDB, _useDb } from '../db/db'
import { lookupBarcode, parseOff, validBarcode } from './barcode'

let n = 0
beforeEach(() => _useDb(new NadiyDB('bc-' + n++)))
const ok = { status: 1, product: { product_name: 'Greek Yogurt', brands: 'Almarai', serving_quantity: 170, nutriments: { 'energy-kcal_100g': 97, proteins_100g: 9, carbohydrates_100g: 4, fat_100g: 5 } } }

describe('الباركود', () => {
  it('التحقق من رقم GS1', () => {
    expect(validBarcode('6281007001234')).toBe(false)
    expect(validBarcode('4006381333931')).toBe(true)
    expect(validBarcode('96385074')).toBe(true)
    expect(validBarcode('abc')).toBe(false)
  })
  it('تحويل بيانات Open Food Facts', () => {
    expect(parseOff('1', ok)).toEqual({ code: '1', name: 'Greek Yogurt — Almarai', kcal: 97, p: 9, c: 4, f: 5, servingG: 170 })
  })
  it('kJ فقط → تحويل إلى سعرات', () => {
    const j = structuredClone(ok) as typeof ok & { product: { nutriments: Record<string, number> } }
    delete (j.product.nutriments as Record<string, number>)['energy-kcal_100g']; j.product.nutriments['energy-kj_100g'] = 406
    expect(parseOff('1', j)!.kcal).toBe(97)
  })
  it('بيانات ناقصة أو غير منطقية → رفض', () => {
    expect(parseOff('1', { status: 0 })).toBeNull()
    expect(parseOff('1', { status: 1, product: { nutriments: { 'energy-kcal_100g': 97 } } })).toBeNull()
    expect(parseOff('1', { status: 1, product: { product_name: 'x', nutriments: { 'energy-kcal_100g': 97, proteins_100g: 90, carbohydrates_100g: 40, fat_100g: 5 } } })).toBeNull()
  })
  it('البحث يحفظ المنتج محليًا ويعمل بعدها من الذاكرة', async () => {
    let calls = 0
    const f = (async () => { calls++; return { ok: true, status: 200, json: async () => ok } }) as unknown as typeof fetch
    const a = await lookupBarcode('4006381333931', f)
    const b = await lookupBarcode('4006381333931', f)
    expect('foodId' in a && a.cached).toBe(false); expect('foodId' in b && b.cached).toBe(true); expect(calls).toBe(1)
  })
  it('منتج غير موجود', async () => {
    const f = (async () => ({ ok: false, status: 404, json: async () => ({}) })) as unknown as typeof fetch
    expect(await lookupBarcode('4006381333931', f)).toEqual({ error: expect.stringContaining('غير موجود') })
  })
})
