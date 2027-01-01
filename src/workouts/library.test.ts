import { describe, expect, it } from 'vitest'
import { EXERCISE_LIST, alternativesFor, canDo, searchExercises } from './library'
import { GROUP_AR, MUSCLE_AR, availableEquipment } from './muscles'
import { REFERENCES } from '../references/references'
import { GLB_DEMO_EXERCISE_IDS, glbDemoFor } from './glbDemos'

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
  it('عروض GLB مربوطة بتمارين مطابقة فقط، والباقي بلا عرض مضلل', () => {
    const ids = new Set(EXERCISE_LIST.map((e) => e.id))
    for (const id of GLB_DEMO_EXERCISE_IDS) expect(ids, id).toContain(id)
    expect(GLB_DEMO_EXERCISE_IDS.length).toBe(8)
    expect(glbDemoFor('bw_squat')?.clip).toBe('squat')
    // سكوات بالبار ليس سكوات بوزن الجسم، فلا عرض له
    expect(glbDemoFor('bb_squat')).toBeNull()
    expect(glbDemoFor('bb_bench')).toBeNull()
  })
  it('لا يوتيوب ولا إطارات خارجية في الكود', () => {
    const files = import.meta.glob('/src/**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
    for (const [f, src] of Object.entries(files)) {
      if (f.includes('.test.')) continue
      expect(src, f).not.toMatch(/youtube|youtu\.be|<iframe/i)
    }
  })
  it('البحث بالعربي والإنجليزي', () => {
    expect(searchExercises('سكوات').length).toBeGreaterThan(2)
    expect(searchExercises('bench').map((e) => e.id)).toContain('bb_bench')
  })
})
