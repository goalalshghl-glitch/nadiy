import { describe, expect, it } from 'vitest'
import { EXERCISE_LIST, alternativesFor, canDo, searchExercises } from './library'
import { GROUP_AR, MUSCLE_AR, availableEquipment } from './muscles'
import { REFERENCES } from '../references/references'
import { EXERCISE_VIDEOS, videoFor } from './videos'

describe('مكتبة التمارين', () => {
  it('المعرفات فريدة والبيانات كاملة', () => {
    const ids = EXERCISE_LIST.map((e) => e.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const e of EXERCISE_LIST) {
      expect(e.ar && e.en && e.desc).toBeTruthy()
      expect(e.steps.length).toBeGreaterThanOrEqual(3)
      expect(e.primary.length).toBeGreaterThan(0)
      for (const m of [...e.primary, ...e.secondary]) expect(MUSCLE_AR[m], `${e.id}:${m}`).toBeDefined()
      for (const a of e.alts) expect(ids, `${e.id} → ${a}`).toContain(a)
      if (e.refId) expect(REFERENCES[e.refId], e.refId).toBeDefined()
    }
  })
  it('كل مجموعة عضلية فيها 3 تمارين على الأقل', () => {
    for (const g of Object.keys(GROUP_AR)) expect(EXERCISE_LIST.filter((e) => e.group === g).length, g).toBeGreaterThanOrEqual(3)
  })
  it('الخواصر والساعد والمنشارية لها تمارين أساسية كافية', () => {
    const primary = (m: string) => EXERCISE_LIST.filter((e) => e.primary.includes(m as never)).length
    expect(primary('obliques')).toBeGreaterThanOrEqual(4)
    expect(primary('forearms')).toBeGreaterThanOrEqual(3)
    expect(primary('serratus')).toBeGreaterThanOrEqual(2)
  })
  it('كل عضلة على خريطة الجسم لها 5 تمارين أساسية على الأقل', () => {
    for (const m of Object.keys(MUSCLE_AR)) {
      const n = EXERCISE_LIST.filter((e) => !['warmup', 'mobility', 'cardio'].includes(e.pattern) && e.primary.includes(m as never)).length
      expect(n, m).toBeGreaterThanOrEqual(5)
    }
  })
  it('وزن الجسم فقط: كل التمارين المتاحة لا تحتاج أدوات', () => {
    const av = availableEquipment('bodyweight', [])
    const ok = EXERCISE_LIST.filter((e) => canDo(e, av))
    expect(ok.length).toBeGreaterThan(15)
    expect(ok.every((e) => e.equipment.every((q) => q === 'bodyweight'))).toBe(true)
  })
  it('أدوات منزلية: الدمبلز المختارة تُفعّل تمارينها', () => {
    const av = availableEquipment('home_basic', ['دمبلز'])
    expect(av.has('dumbbell')).toBe(true)
    expect(av.has('barbell')).toBe(false)
  })
  it('البدائل تحترم الأدوات المتاحة', () => {
    const av = availableEquipment('bodyweight', [])
    const alts = alternativesFor('bb_bench', av)
    expect(alts.map((a) => a.id)).toContain('pushup')
    expect(alts.every((a) => canDo(a, av))).toBe(true)
  })
  it('كل تمرين له مقطع يوتيوب مقصوص على الأداء بقص صالح', () => {
    for (const e of EXERCISE_LIST) {
      const clip = videoFor(e.id)
      expect(clip, e.id).toBeDefined()
      expect(clip!.videoId, e.id).toMatch(/^[A-Za-z0-9_-]{11}$/)
      expect(clip!.start, e.id).toBeGreaterThanOrEqual(0)
      expect(clip!.end, e.id).toBeGreaterThan(clip!.start)
    }
    expect(Object.keys(EXERCISE_VIDEOS).length).toBe(EXERCISE_LIST.length)
  })
  it('البحث بالعربي والإنجليزي', () => {
    expect(searchExercises('سكوات').length).toBeGreaterThan(2)
    expect(searchExercises('bench').map((e) => e.id)).toContain('bb_bench')
  })
})
