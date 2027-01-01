import { describe, expect, it } from 'vitest'
import { BACK_MASKS, FRONT_MASKS } from './bodyMasks'
import { BACK_PATHS, FRONT_PATHS } from './bodyPaths'
import type { Muscle } from '../../workouts/muscles'

// منطقة الضغط لازم تطابق التظليل الأحمر: تضغط مكانًا فيتلوّن المكان نفسه.
const TOL = 14
for (const [name, masks, paths] of [['أمامي', FRONT_MASKS, FRONT_PATHS], ['خلفي', BACK_MASKS, BACK_PATHS]] as const) {
  describe(`مناطق الضغط تطابق التظليل: ${name}`, () => {
    it('نفس العضلات في الاثنين', () => expect(Object.keys(paths).sort()).toEqual(Object.keys(masks).sort()))
    for (const m of Object.keys(masks) as Muscle[]) {
      it(m, () => {
        const k = masks[m]!
        const pts = [...(paths[m] ?? '').matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((x) => [Number(x[1]), Number(x[2])])
        const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1])
        const diff = [Math.min(...xs) - k.x, Math.min(...ys) - k.y, Math.max(...xs) - k.x - k.w, Math.max(...ys) - k.y - k.h]
        expect(Math.max(...diff.map(Math.abs))).toBeLessThanOrEqual(TOL)
      })
    }
  })
}
