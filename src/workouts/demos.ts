// عروض حركة أصلية من ناديي — شخصية مرسومة عندنا وحركات مبرمجة داخل الحزمة.
// لا فيديوهات ولا روابط خارجية: العرض يعمل دون إنترنت وملكيته للمشروع.
import type { Exercise } from './library'
import type { Equipment } from './muscles'

export type Pt = [number, number]
export interface Pose {
  head: Pt; neck: Pt; hip: Pt; sh: Pt
  el: Pt; ha: Pt; el2: Pt; ha2: Pt
  kn: Pt; ft: Pt; kn2: Pt; ft2: Pt
}
export type Prop = 'barbell' | 'dumbbell' | 'cable' | 'band' | 'kettlebell' | 'none'
export interface Demo {
  key: string
  frames: Pose[]
  prop: Prop
  /** خط بنش/مقعد [x1,y1,x2,y2] */
  bench?: [number, number, number, number]
  /** نقطة تثبيت الكيبل/الحبل */
  anchor?: Pt
  /** عارضة عقلة عند هذا الارتفاع */
  barY?: number
  /** إطار جهاز/جدار/باب: خطوط [x1,y1,x2,y2][] */
  frame?: [number, number, number, number][]
  /** لوح دفع أرجل عند [x,y] */
  plate?: Pt
  treadmill?: boolean
  bike?: boolean
}

// وضع الوقوف الجانبي الأساسي (الوجه لليمين)، والأرض عند y=150 في مساحة 220×170.
const STAND: Pose = {
  head: [110, 30], neck: [110, 46], hip: [110, 88], sh: [110, 50],
  el: [113, 72], ha: [113, 95], el2: [103, 72], ha2: [103, 95],
  kn: [113, 118], ft: [118, 150], kn2: [103, 118], ft2: [99, 150],
}
// وضع الوقوف الأمامي.
const FRONT: Pose = {
  head: [110, 30], neck: [110, 46], hip: [110, 88], sh: [110, 50],
  el: [89, 72], ha: [85, 95], el2: [131, 72], ha2: [135, 95],
  kn: [99, 118], ft: [97, 150], kn2: [121, 118], ft2: [123, 150],
}
const p = (base: Pose, over: Partial<Pose>): Pose => ({ ...base, ...over })
const s = (over: Partial<Pose>) => p(STAND, over)
const f = (over: Partial<Pose>) => p(FRONT, over)

const propOf = (e: Exercise): Prop => {
  const q: Equipment[] = e.equipment
  if (q.includes('barbell')) return 'barbell'
  if (q.includes('dumbbell')) return 'dumbbell'
  if (q.includes('cable')) return 'cable'
  if (q.includes('band')) return 'band'
  if (q.includes('kettlebell')) return 'kettlebell'
  return 'none'
}

// الاستلقاء على بنش أفقي (الرأس يسارًا).
const LYING = (over: Partial<Pose>): Pose => ({
  head: [56, 94], neck: [72, 99], hip: [118, 103], sh: [76, 100],
  el: [82, 80], ha: [80, 56], el2: [72, 82], ha2: [70, 58],
  kn: [140, 118], ft: [143, 150], kn2: [130, 120], ft2: [129, 150],
  ...over,
})
// الانبطاح على الأرض/بنش (الرأس يسارًا).
const PRONE = (over: Partial<Pose>): Pose => ({
  head: [46, 124], neck: [62, 128], hip: [114, 130], sh: [66, 128],
  el: [52, 140], ha: [34, 142], el2: [58, 142], ha2: [42, 146],
  kn: [152, 132], ft: [188, 128], kn2: [148, 138], ft2: [182, 140],
  ...over,
})
// الاستلقاء على الظهر على الأرض.
const SUPINE = (over: Partial<Pose>): Pose => ({
  head: [48, 138], neck: [64, 140], hip: [112, 140], sh: [68, 140],
  el: [84, 146], ha: [102, 146], el2: [80, 150], ha2: [96, 152],
  kn: [140, 118], ft: [142, 150], kn2: [130, 122], ft2: [128, 150],
  ...over,
})
// الجلوس على مقعد (الوجه لليمين).
const SEATED = (over: Partial<Pose>): Pose => ({
  head: [94, 34], neck: [94, 50], hip: [94, 92], sh: [96, 54],
  el: [100, 76], ha: [104, 98], el2: [88, 76], ha2: [90, 98],
  kn: [122, 104], ft: [124, 150], kn2: [112, 106], ft2: [110, 150],
  ...over,
})
// الانحناء من الورك (تجديف/رفعة): الجذع مائل والرأس يسارًا.
const HINGE = (over: Partial<Pose>): Pose => ({
  head: [68, 60], neck: [84, 66], hip: [130, 86], sh: [86, 68],
  el: [90, 96], ha: [92, 124], el2: [82, 96], ha2: [84, 124],
  kn: [128, 118], ft: [130, 150], kn2: [118, 118], ft2: [116, 150],
  ...over,
})
// التعلق على العقلة.
const HANG = (over: Partial<Pose>): Pose => ({
  head: [110, 54], neck: [110, 68], hip: [110, 108], sh: [110, 72],
  el: [94, 48], ha: [98, 26], el2: [126, 48], ha2: [122, 26],
  kn: [113, 132], ft: [116, 156], kn2: [103, 132], ft2: [100, 156],
  ...over,
})
// البلانك/الضغط (الرأس يسارًا).
const PLANK = (over: Partial<Pose>): Pose => ({
  head: [50, 76], neck: [66, 82], hip: [128, 90], sh: [68, 84],
  el: [70, 112], ha: [72, 146], el2: [60, 112], ha2: [62, 146],
  kn: [160, 110], ft: [188, 132], kn2: [154, 116], ft2: [180, 140],
  ...over,
})

type Builder = (e: Exercise) => Demo
const d = (key: string, frames: Pose[], rest: Partial<Demo> = {}): Demo => ({ key, frames, prop: 'none', ...rest })

const BUILDERS: Record<string, Builder> = {
  bench: (e) => d('bench', [
    LYING({}),
    LYING({ el: [60, 94], ha: [79, 84], el2: [52, 96], ha2: [70, 86] }),
  ], { prop: propOf(e), bench: [38, 108, 150, 108] }),
  incline_bench: (e) => d('incline_bench', [
    LYING({ head: [50, 72], neck: [66, 82], sh: [70, 84], el: [76, 64], ha: [74, 40], el2: [66, 66], ha2: [64, 42] }),
    LYING({ head: [50, 72], neck: [66, 82], sh: [70, 84], el: [52, 80], ha: [72, 70], el2: [46, 84], ha2: [64, 72] }),
  ], { prop: propOf(e), bench: [36, 84, 150, 110] }),
  pushup: () => d('pushup', [
    PLANK({}),
    PLANK({ head: [50, 98], neck: [66, 104], hip: [128, 106], sh: [68, 106], el: [50, 120], el2: [42, 122] }),
  ]),
  scap_pushup: () => d('scap_pushup', [
    PLANK({}),
    PLANK({ head: [50, 86], neck: [66, 92], hip: [128, 96], sh: [68, 94] }),
  ]),
  machine_press: () => d('machine_press', [
    SEATED({ el: [84, 78], ha: [102, 70], el2: [76, 80], ha2: [94, 72] }),
    SEATED({ el: [122, 66], ha: [150, 64], el2: [114, 70], ha2: [142, 68] }),
  ], { bench: [66, 96, 110, 96], frame: [[62, 40, 62, 150], [62, 40, 150, 40]] }),
  fly_lying: (e) => d('fly_lying', [
    LYING({}),
    LYING({ el: [58, 88], ha: [40, 96], el2: [52, 94], ha2: [36, 104] }),
  ], { prop: propOf(e), bench: [38, 108, 150, 108] }),
  fly_standing: (e) => d('fly_standing', [
    s({ el: [92, 70], ha: [84, 64], el2: [128, 70], ha2: [138, 64] }),
    s({ el: [120, 66], ha: [146, 64], el2: [116, 72], ha2: [140, 72] }),
  ], { prop: propOf(e), anchor: [196, 44] }),
  punch: (e) => d('punch', [
    s({ el: [98, 76], ha: [110, 68] }),
    s({ el: [130, 64], ha: [156, 62] }),
  ], { prop: propOf(e), anchor: [22, 66] }),
  wall_slide: () => d('wall_slide', [
    s({ el: [130, 50], ha: [144, 30], el2: [122, 54], ha2: [136, 34] }),
    s({ el: [126, 76], ha: [144, 66], el2: [118, 80], ha2: [136, 70] }),
  ], { frame: [[152, 14, 152, 150]] }),
  lat_pulldown: (e) => d('lat_pulldown', [
    SEATED({ el: [104, 48], ha: [120, 28], el2: [84, 50], ha2: [96, 30] }),
    SEATED({ el: [84, 74], ha: [110, 68], el2: [72, 78], ha2: [98, 72] }),
  ], { prop: propOf(e), bench: [66, 96, 118, 96], anchor: [118, 14], frame: [[170, 14, 170, 150], [118, 14, 170, 14]] }),
  pullup: () => d('pullup', [
    HANG({}),
    HANG({ head: [110, 36], neck: [110, 50], hip: [110, 90], sh: [110, 54], el: [86, 46], el2: [134, 46], kn: [113, 116], ft: [116, 144], kn2: [103, 116], ft2: [100, 144] }),
  ], { barY: 24 }),
  band_pulldown: (e) => d('band_pulldown', [
    s({ el: [124, 48], ha: [138, 26], el2: [104, 48], ha2: [116, 28] }),
    s({ el: [92, 76], ha: [116, 72], el2: [82, 80], ha2: [104, 76] }),
  ], { prop: propOf(e), anchor: [152, 14] }),
  dead_hang: () => d('dead_hang', [
    HANG({}),
    HANG({ hip: [112, 110], kn: [116, 134], ft: [120, 157], kn2: [106, 134], ft2: [104, 157] }),
  ], { barY: 24 }),
  hanging_knee: () => d('hanging_knee', [
    HANG({}),
    HANG({ kn: [138, 104], ft: [132, 134], kn2: [128, 108], ft2: [122, 138] }),
  ], { barY: 24 }),
  row_bent: (e) => d('row_bent', [
    HINGE({}),
    HINGE({ el: [108, 84], ha: [106, 104], el2: [100, 88], ha2: [98, 108] }),
  ], { prop: propOf(e) }),
  row_one: (e) => d('row_one', [
    HINGE({ el2: [74, 88], ha2: [66, 106] }),
    HINGE({ el: [108, 84], ha: [106, 104], el2: [74, 88], ha2: [66, 106] }),
  ], { prop: propOf(e), bench: [40, 108, 110, 108] }),
  row_seated: (e) => d('row_seated', [
    SEATED({ el: [118, 82], ha: [140, 84], el2: [110, 88], ha2: [132, 90], kn: [128, 112], ft: [150, 138], kn2: [118, 116], ft2: [140, 144] }),
    SEATED({ el: [82, 90], ha: [102, 88], el2: [76, 96], ha2: [94, 94], kn: [128, 112], ft: [150, 138], kn2: [118, 116], ft2: [140, 144] }),
  ], { prop: propOf(e), bench: [62, 96, 112, 96], anchor: [198, 86] }),
  inverted_row: () => d('inverted_row', [
    { head: [58, 96], neck: [74, 100], hip: [130, 118], sh: [76, 102], el: [80, 84], ha: [78, 64], el2: [70, 86], ha2: [68, 66], kn: [158, 132], ft: [186, 148], kn2: [152, 138], ft2: [178, 152] },
    { head: [58, 78], neck: [74, 82], hip: [130, 112], sh: [76, 84], el: [56, 84], ha: [78, 64], el2: [48, 88], ha2: [68, 66], kn: [158, 130], ft: [186, 148], kn2: [152, 136], ft2: [178, 152] },
  ], { barY: 62 }),
  back_extension: () => d('back_extension', [
    { head: [44, 112], neck: [62, 106], hip: [112, 94], sh: [64, 104], el: [76, 124], ha: [88, 140], el2: [68, 126], ha2: [80, 142], kn: [148, 106], ft: [182, 128], kn2: [142, 112], ft2: [174, 136] },
    { head: [44, 66], neck: [62, 76], hip: [112, 94], sh: [64, 78], el: [76, 100], ha: [88, 116], el2: [68, 102], ha2: [80, 118], kn: [148, 106], ft: [182, 128], kn2: [142, 112], ft2: [174, 136] },
  ], { bench: [96, 100, 150, 100] }),
  superman: () => d('superman', [
    PRONE({ el: [44, 132], ha: [26, 128], el2: [50, 138], ha2: [34, 138] }),
    PRONE({ head: [46, 108], neck: [62, 114], hip: [114, 126], sh: [66, 114], el: [44, 118], ha: [26, 110], el2: [50, 124], ha2: [34, 120], kn: [152, 124], ft: [188, 106], kn2: [148, 130], ft2: [182, 116] }),
  ]),
  bird_dog: () => d('bird_dog', [
    { head: [54, 82], neck: [70, 86], hip: [132, 88], sh: [72, 88], el: [72, 116], ha: [72, 146], el2: [82, 116], ha2: [82, 146], kn: [134, 122], ft: [152, 146], kn2: [124, 122], ft2: [142, 146] },
    { head: [54, 82], neck: [70, 86], hip: [132, 88], sh: [72, 88], el: [52, 86], ha: [30, 84], el2: [82, 116], ha2: [82, 146], kn: [134, 122], ft: [152, 146], kn2: [162, 92], ft2: [194, 88] },
  ]),
  hinge_bar: (e) => d('hinge_bar', [
    s({ el: [104, 70], ha: [96, 56], el2: [96, 72], ha2: [88, 58] }),
    HINGE({ el: [96, 82], ha: [88, 70], el2: [88, 84], ha2: [80, 72] }),
  ], { prop: propOf(e) }),
  shrug: (e) => d('shrug', [
    s({ ha: [114, 102], ha2: [102, 102] }),
    s({ neck: [110, 42], sh: [110, 42], el: [113, 64], ha: [114, 92], el2: [103, 64], ha2: [102, 92] }),
  ], { prop: propOf(e) }),
  incline_shrug: (e) => d('incline_shrug', [
    LYING({ head: [50, 72], neck: [66, 82], sh: [70, 84], el: [68, 104], ha: [68, 126], el2: [60, 106], ha2: [60, 128] }),
    LYING({ head: [50, 72], neck: [64, 78], sh: [68, 78], el: [66, 98], ha: [68, 118], el2: [58, 100], ha2: [60, 120] }),
  ], { prop: propOf(e), bench: [36, 84, 150, 110] }),
  prone_y: () => d('prone_y', [
    PRONE({ el: [48, 116], ha: [34, 100], el2: [56, 122], ha2: [44, 108] }),
    PRONE({ head: [46, 116], neck: [62, 120], sh: [66, 120], el: [46, 100], ha: [30, 80], el2: [54, 106], ha2: [40, 88] }),
  ], { bench: [30, 134, 170, 134] }),
  prone_t: () => d('prone_t', [
    PRONE({ el: [52, 118], ha: [38, 108], el2: [60, 124], ha2: [48, 116] }),
    PRONE({ head: [46, 116], neck: [62, 120], sh: [66, 120], el: [44, 104], ha: [24, 98], el2: [52, 110], ha2: [34, 106] }),
  ], { bench: [30, 134, 170, 134] }),
  farmers: (e) => d('farmers', [
    s({ kn: [126, 116], ft: [140, 146], kn2: [94, 120], ft2: [84, 148], ha: [114, 102], ha2: [102, 102] }),
    s({ kn: [96, 118], ft: [86, 148], kn2: [124, 114], ft2: [138, 144], ha: [114, 102], ha2: [102, 102] }),
  ], { prop: propOf(e) }),
  ohp: (e) => d('ohp', [
    s({ el: [94, 70], ha: [102, 54], el2: [122, 70], ha2: [118, 54] }),
    s({ el: [108, 42], ha: [108, 18], el2: [114, 42], ha2: [114, 18] }),
  ], { prop: propOf(e) }),
  machine_shoulder: () => d('machine_shoulder', [
    SEATED({ el: [80, 72], ha: [92, 52], el2: [108, 72], ha2: [102, 52] }),
    SEATED({ el: [92, 40], ha: [94, 16], el2: [100, 40], ha2: [100, 16] }),
  ], { bench: [66, 96, 112, 96], frame: [[58, 16, 58, 150], [58, 16, 130, 16]] }),
  pike: () => d('pike', [
    { head: [62, 110], neck: [78, 100], hip: [134, 62], sh: [80, 102], el: [72, 124], ha: [68, 148], el2: [62, 124], ha2: [58, 148], kn: [152, 104], ft: [166, 148], kn2: [144, 106], ft2: [156, 148] },
    { head: [62, 128], neck: [78, 112], hip: [134, 66], sh: [80, 114], el: [54, 126], ha: [68, 148], el2: [46, 128], ha2: [58, 148], kn: [152, 106], ft: [166, 148], kn2: [144, 108], ft2: [156, 148] },
  ]),
  lateral: (e) => d('lateral', [
    f({}),
    f({ el: [78, 58], ha: [54, 52], el2: [142, 58], ha2: [166, 52] }),
  ], { prop: propOf(e), anchor: e.equipment.includes('cable') ? [196, 140] : e.equipment.includes('band') ? [110, 150] : undefined }),
  face_pull: (e) => d('face_pull', [
    s({ el: [126, 64], ha: [148, 56], el2: [120, 72], ha2: [142, 66] }),
    s({ el: [84, 58], ha: [104, 50], el2: [80, 68], ha2: [100, 60] }),
  ], { prop: propOf(e), anchor: [198, 52] }),
  reverse_fly: (e) => d('reverse_fly', [
    HINGE({}),
    HINGE({ el: [74, 88], ha: [54, 76], el2: [68, 96], ha2: [50, 88] }),
  ], { prop: propOf(e), anchor: e.equipment.includes('cable') ? [198, 60] : undefined }),
  pull_apart: (e) => d('pull_apart', [
    f({ el: [98, 66], ha: [106, 62], el2: [122, 66], ha2: [114, 62] }),
    f({ el: [80, 62], ha: [56, 58], el2: [140, 62], ha2: [164, 58] }),
  ], { prop: propOf(e) }),
  pec_deck: () => d('pec_deck', [
    f({ head: [110, 34], neck: [110, 50], hip: [110, 92], sh: [110, 54], el: [82, 66], ha: [66, 54], el2: [138, 66], ha2: [154, 54], kn: [96, 110], ft: [94, 150], kn2: [124, 110], ft2: [126, 150] }),
    f({ head: [110, 34], neck: [110, 50], hip: [110, 92], sh: [110, 54], el: [96, 70], ha: [106, 58], el2: [124, 70], ha2: [114, 58], kn: [96, 110], ft: [94, 150], kn2: [124, 110], ft2: [126, 150] }),
  ], { bench: [78, 98, 142, 98], frame: [[52, 30, 52, 150], [168, 30, 168, 150]] }),
  curl: (e) => d('curl', [
    s({ ha: [115, 98], ha2: [103, 98] }),
    s({ el: [112, 74], ha: [102, 54], el2: [104, 74], ha2: [94, 56] }),
  ], { prop: propOf(e), anchor: e.equipment.includes('cable') ? [150, 148] : e.equipment.includes('band') ? [110, 150] : undefined }),
  wrist: (e) => d('wrist', [
    SEATED({ el: [104, 92], ha: [132, 92], el2: [96, 96], ha2: [124, 98] }),
    SEATED({ el: [104, 92], ha: [134, 74], el2: [96, 96], ha2: [126, 80] }),
  ], { prop: propOf(e), bench: [66, 98, 150, 98] }),
  wrist_reverse: (e) => d('wrist_reverse', [
    SEATED({ el: [104, 92], ha: [132, 80], el2: [96, 96], ha2: [124, 86] }),
    SEATED({ el: [104, 92], ha: [134, 98], el2: [96, 96], ha2: [126, 102] }),
  ], { prop: propOf(e), bench: [66, 98, 150, 98] }),
  pushdown: (e) => d('pushdown', [
    s({ el: [108, 72], ha: [126, 86], el2: [100, 74], ha2: [118, 90] }),
    s({ el: [108, 72], ha: [128, 118], el2: [100, 74], ha2: [120, 120] }),
  ], { prop: propOf(e), anchor: [142, 16] }),
  oh_extension: (e) => d('oh_extension', [
    s({ el: [98, 44], ha: [104, 22], el2: [118, 44], ha2: [112, 22] }),
    s({ el: [100, 42], ha: [86, 60], el2: [116, 42], ha2: [100, 62] }),
  ], { prop: propOf(e) }),
  skull: (e) => d('skull', [
    LYING({}),
    LYING({ el: [80, 80], ha: [54, 72], el2: [72, 82], ha2: [48, 76] }),
  ], { prop: propOf(e), bench: [38, 108, 150, 108] }),
  bench_dip: () => d('bench_dip', [
    { head: [98, 40], neck: [98, 56], hip: [102, 98], sh: [100, 60], el: [86, 82], ha: [76, 104], el2: [92, 84], ha2: [84, 104], kn: [134, 110], ft: [152, 146], kn2: [126, 114], ft2: [142, 148] },
    { head: [98, 58], neck: [98, 74], hip: [102, 118], sh: [100, 78], el: [68, 96], ha: [76, 104], el2: [74, 100], ha2: [84, 104], kn: [134, 122], ft: [152, 146], kn2: [126, 126], ft2: [142, 148] },
  ], { bench: [40, 108, 92, 108] }),
  squat: (e) => d('squat', [
    s({ el: [100, 70], ha: [94, 54], el2: [92, 72], ha2: [86, 56] }),
    { head: [100, 56], neck: [100, 70], hip: [90, 108], sh: [100, 74], el: [92, 90], ha: [86, 74], el2: [84, 92], ha2: [78, 76], kn: [124, 118], ft: [118, 150], kn2: [112, 120], ft2: [104, 150] },
  ], { prop: propOf(e) }),
  goblet: (e) => d('goblet', [
    s({ el: [118, 76], ha: [126, 62], el2: [104, 78], ha2: [118, 64] }),
    { head: [100, 56], neck: [100, 70], hip: [90, 108], sh: [100, 74], el: [112, 92], ha: [118, 80], el2: [100, 94], ha2: [110, 82], kn: [124, 118], ft: [118, 150], kn2: [112, 120], ft2: [104, 150] },
  ], { prop: propOf(e) }),
  squat_arms: () => d('squat_arms', [
    s({ el: [116, 72], ha: [118, 94], el2: [104, 72], ha2: [102, 94] }),
    { head: [100, 56], neck: [100, 70], hip: [90, 108], sh: [100, 74], el: [124, 82], ha: [148, 80], el2: [116, 88], ha2: [140, 88], kn: [124, 118], ft: [118, 150], kn2: [112, 120], ft2: [104, 150] },
  ]),
  leg_press: () => d('leg_press', [
    { head: [62, 62], neck: [78, 72], hip: [104, 102], sh: [82, 76], el: [92, 96], ha: [104, 112], el2: [84, 98], ha2: [96, 114], kn: [142, 92], ft: [172, 82], kn2: [134, 100], ft2: [166, 92] },
    { head: [62, 62], neck: [78, 72], hip: [104, 102], sh: [82, 76], el: [92, 96], ha: [104, 112], el2: [84, 98], ha2: [96, 114], kn: [120, 78], ft: [172, 82], kn2: [114, 88], ft2: [166, 92] },
  ], { bench: [48, 112, 116, 112], plate: [178, 86] }),
  leg_extension: () => d('leg_extension', [
    SEATED({ kn: [124, 104], ft: [126, 146], kn2: [114, 106], ft2: [114, 146] }),
    SEATED({ kn: [124, 104], ft: [158, 100], kn2: [114, 106], ft2: [148, 108] }),
  ], { bench: [66, 98, 116, 98], frame: [[160, 70, 160, 150]] }),
  leg_curl: () => d('leg_curl', [
    PRONE({ kn: [152, 128], ft: [188, 124], kn2: [146, 134], ft2: [180, 134] }),
    PRONE({ kn: [152, 128], ft: [170, 92], kn2: [146, 134], ft2: [162, 100] }),
  ], { bench: [30, 136, 170, 136] }),
  rdl: (e) => d('rdl', [
    s({ ha: [115, 98], ha2: [103, 98] }),
    HINGE({ el: [102, 98], ha: [106, 126], el2: [94, 98], ha2: [98, 126] }),
  ], { prop: propOf(e) }),
  hip_thrust: (e) => d('hip_thrust', [
    { head: [52, 82], neck: [68, 90], hip: [114, 112], sh: [72, 92], el: [84, 106], ha: [98, 110], el2: [78, 110], ha2: [92, 114], kn: [140, 116], ft: [142, 150], kn2: [130, 118], ft2: [130, 150] },
    { head: [52, 82], neck: [68, 90], hip: [114, 92], sh: [72, 92], el: [84, 100], ha: [98, 94], el2: [78, 104], ha2: [92, 98], kn: [140, 110], ft: [142, 150], kn2: [130, 112], ft2: [130, 150] },
  ], { prop: propOf(e), bench: [34, 96, 84, 96] }),
  glute_bridge: () => d('glute_bridge', [
    SUPINE({ hip: [112, 138] }),
    SUPINE({ hip: [112, 112], kn: [140, 110], kn2: [130, 114] }),
  ]),
  split_squat: (e) => d('split_squat', [
    s({ kn: [126, 116], ft: [138, 150], kn2: [94, 118], ft2: [76, 148] }),
    { head: [104, 52], neck: [104, 66], hip: [104, 106], sh: [104, 70], el: [110, 92], ha: [112, 114], el2: [98, 92], ha2: [98, 114], kn: [134, 118], ft: [140, 150], kn2: [88, 128], ft2: [74, 148] },
  ], { prop: propOf(e), bench: [44, 112, 84, 112] }),
  lunge: (e) => d('lunge', [
    s({}),
    { head: [102, 54], neck: [102, 68], hip: [102, 104], sh: [102, 72], el: [110, 94], ha: [112, 116], el2: [96, 94], ha2: [96, 116], kn: [136, 116], ft: [144, 150], kn2: [84, 126], ft2: [66, 148] },
  ], { prop: propOf(e) }),
  cossack: () => d('cossack', [
    f({ kn: [88, 118], ft: [74, 150], kn2: [132, 118], ft2: [146, 150], el: [112, 74], ha: [118, 94], el2: [108, 74], ha2: [104, 94] }),
    f({ head: [88, 52], neck: [88, 66], hip: [92, 106], sh: [88, 70], kn: [76, 120], ft: [70, 150], kn2: [138, 112], ft2: [152, 148], el: [104, 88], ha: [124, 96], el2: [94, 90], ha2: [112, 102] }),
  ]),
  calf: (e) => d('calf', [
    s({ ha: [115, 98], ha2: [103, 98] }),
    s({ head: [110, 22], neck: [110, 38], hip: [110, 80], sh: [110, 42], el: [113, 64], ha: [115, 90], el2: [103, 64], ha2: [103, 90], kn: [113, 112], ft: [120, 146], kn2: [103, 112], ft2: [101, 146] }),
  ], { prop: propOf(e) }),
  calf_single: () => d('calf_single', [
    s({ kn2: [96, 112], ft2: [88, 134] }),
    s({ head: [110, 22], neck: [110, 38], hip: [110, 80], sh: [110, 42], kn: [113, 112], ft: [120, 146], kn2: [96, 106], ft2: [88, 128] }),
  ]),
  calf_seated: () => d('calf_seated', [
    SEATED({ el: [106, 84], ha: [120, 96], el2: [96, 86], ha2: [110, 98], ft: [126, 148], ft2: [112, 148] }),
    SEATED({ el: [106, 80], ha: [120, 90], el2: [96, 82], ha2: [110, 92], kn: [122, 98], ft: [128, 144], kn2: [112, 100], ft2: [114, 144] }),
  ], { bench: [66, 98, 116, 98], frame: [[104, 84, 140, 84]] }),
  calf_press: () => d('calf_press', [
    { head: [62, 62], neck: [78, 72], hip: [104, 102], sh: [82, 76], el: [92, 96], ha: [104, 112], el2: [84, 98], ha2: [96, 114], kn: [142, 92], ft: [170, 88], kn2: [134, 100], ft2: [164, 98] },
    { head: [62, 62], neck: [78, 72], hip: [104, 102], sh: [82, 76], el: [92, 96], ha: [104, 112], el2: [84, 98], ha2: [96, 114], kn: [142, 92], ft: [176, 78], kn2: [134, 100], ft2: [170, 88] },
  ], { bench: [48, 112, 116, 112], plate: [182, 84] }),
  adduction_stand: (e) => d('adduction_stand', [
    f({ kn2: [140, 116], ft2: [160, 146] }),
    f({ kn2: [124, 118], ft2: [128, 150] }),
  ], { prop: propOf(e), anchor: e.equipment.includes('cable') ? [198, 140] : e.equipment.includes('band') ? [196, 146] : undefined }),
  adduction_machine: () => d('adduction_machine', [
    f({ head: [110, 34], neck: [110, 50], hip: [110, 92], sh: [110, 54], kn: [82, 110], ft: [76, 148], kn2: [138, 110], ft2: [144, 148] }),
    f({ head: [110, 34], neck: [110, 50], hip: [110, 92], sh: [110, 54], kn: [100, 112], ft: [96, 148], kn2: [120, 112], ft2: [124, 148] }),
  ], { bench: [78, 98, 142, 98], frame: [[60, 60, 60, 150], [160, 60, 160, 150]] }),
  side_lying_adduction: () => d('side_lying_adduction', [
    { head: [48, 120], neck: [64, 126], hip: [114, 132], sh: [68, 126], el: [58, 142], ha: [44, 148], el2: [76, 140], ha2: [92, 146], kn: [150, 134], ft: [186, 132], kn2: [148, 140], ft2: [184, 142] },
    { head: [48, 120], neck: [64, 126], hip: [114, 132], sh: [68, 126], el: [58, 142], ha: [44, 148], el2: [76, 140], ha2: [92, 146], kn: [150, 134], ft: [186, 132], kn2: [148, 118], ft2: [184, 104] },
  ]),
  copenhagen: () => d('copenhagen', [
    { head: [48, 92], neck: [64, 98], hip: [118, 112], sh: [68, 100], el: [62, 124], ha: [58, 148], el2: [76, 122], ha2: [92, 128], kn: [150, 104], ft: [178, 100], kn2: [146, 128], ft2: [172, 142] },
    { head: [48, 86], neck: [64, 92], hip: [118, 102], sh: [68, 94], el: [62, 120], ha: [58, 148], el2: [76, 116], ha2: [92, 120], kn: [150, 98], ft: [178, 96], kn2: [146, 116], ft2: [172, 130] },
  ], { bench: [158, 104, 200, 104] }),
  plank: () => d('plank', [
    PLANK({ el: [74, 116], ha: [92, 144], el2: [66, 118], ha2: [84, 146] }),
    PLANK({ head: [50, 72], neck: [66, 78], hip: [128, 86], sh: [68, 80], el: [74, 112], ha: [92, 144], el2: [66, 114], ha2: [84, 146] }),
  ]),
  side_plank: () => d('side_plank', [
    { head: [48, 84], neck: [64, 92], hip: [120, 108], sh: [68, 94], el: [62, 120], ha: [58, 148], el2: [84, 84], ha2: [96, 62], kn: [154, 122], ft: [188, 140], kn2: [150, 130], ft2: [182, 148] },
    { head: [48, 78], neck: [64, 86], hip: [120, 100], sh: [68, 88], el: [62, 118], ha: [58, 148], el2: [84, 78], ha2: [96, 56], kn: [154, 116], ft: [188, 136], kn2: [150, 124], ft2: [182, 144] },
  ]),
  russian_twist: (e) => d('russian_twist', [
    { head: [92, 52], neck: [96, 66], hip: [104, 104], sh: [98, 70], el: [84, 88], ha: [70, 96], el2: [104, 88], ha2: [82, 100], kn: [132, 104], ft: [150, 132], kn2: [124, 112], ft2: [140, 140] },
    { head: [112, 52], neck: [110, 66], hip: [104, 104], sh: [110, 70], el: [124, 88], ha: [140, 96], el2: [116, 90], ha2: [130, 102], kn: [132, 104], ft: [150, 132], kn2: [124, 112], ft2: [140, 140] },
  ], { prop: propOf(e) }),
  woodchopper: (e) => d('woodchopper', [
    s({ el: [128, 44], ha: [148, 30], el2: [120, 52], ha2: [138, 40] }),
    s({ head: [102, 38], neck: [104, 54], hip: [108, 90], sh: [104, 58], el: [84, 92], ha: [66, 112], el2: [92, 96], ha2: [76, 116], kn: [116, 118], ft: [120, 150], kn2: [100, 118], ft2: [96, 150] }),
  ], { prop: propOf(e), anchor: [196, 20] }),
  pallof: (e) => d('pallof', [
    s({ el: [104, 74], ha: [118, 70], el2: [98, 80], ha2: [112, 76] }),
    s({ el: [130, 68], ha: [156, 66], el2: [126, 74], ha2: [150, 72] }),
  ], { prop: propOf(e), anchor: [22, 66] }),
  dead_bug: () => d('dead_bug', [
    SUPINE({ el: [62, 116], ha: [60, 92], el2: [76, 118], ha2: [76, 96], kn: [128, 108], ft: [124, 84], kn2: [118, 112], ft2: [112, 88] }),
    SUPINE({ el: [44, 124], ha: [26, 118], el2: [76, 118], ha2: [76, 96], kn: [140, 124], ft: [168, 138], kn2: [118, 112], ft2: [112, 88] }),
  ]),
  crunch: () => d('crunch', [
    SUPINE({ el: [56, 128], ha: [48, 132], el2: [60, 134], ha2: [52, 140] }),
    SUPINE({ head: [56, 118], neck: [70, 128], sh: [74, 128], el: [62, 112], ha: [56, 116], el2: [66, 118], ha2: [60, 122] }),
  ]),
  cable_crunch: (e) => d('cable_crunch', [
    { head: [96, 44], neck: [98, 58], hip: [104, 96], sh: [100, 62], el: [92, 52], ha: [100, 40], el2: [106, 54], ha2: [110, 42], kn: [104, 128], ft: [82, 148], kn2: [116, 128], ft2: [96, 150] },
    { head: [78, 74], neck: [88, 82], hip: [104, 98], sh: [90, 84], el: [80, 74], ha: [86, 62], el2: [94, 78], ha2: [98, 66], kn: [104, 128], ft: [82, 148], kn2: [116, 128], ft2: [96, 150] },
  ], { prop: propOf(e), anchor: [150, 16] }),
  bicycle: () => d('bicycle', [
    SUPINE({ head: [56, 122], neck: [70, 130], sh: [74, 130], el: [60, 114], ha: [54, 118], el2: [82, 124], ha2: [76, 128], kn: [126, 106], ft: [118, 84], kn2: [148, 128], ft2: [178, 140] }),
    SUPINE({ head: [56, 122], neck: [70, 130], sh: [74, 130], el: [82, 124], ha: [76, 128], el2: [60, 114], ha2: [54, 118], kn: [148, 128], ft: [178, 140], kn2: [126, 106], ft2: [118, 84] }),
  ]),
  heel_touches: () => d('heel_touches', [
    SUPINE({ el: [84, 142], ha: [104, 144], el2: [80, 146], ha2: [98, 150] }),
    SUPINE({ head: [54, 130], neck: [68, 134], sh: [72, 134], el: [92, 140], ha: [118, 142], el2: [76, 142], ha2: [92, 148] }),
  ]),
  walk: () => d('walk', [
    s({ el: [124, 70], ha: [134, 90], el2: [92, 72], ha2: [84, 92], kn: [128, 114], ft: [144, 144], kn2: [94, 120], ft2: [82, 148] }),
    s({ el: [94, 72], ha: [86, 92], el2: [122, 70], ha2: [132, 90], kn: [96, 120], ft: [84, 148], kn2: [126, 112], ft2: [140, 142] }),
  ]),
  treadmill: () => d('treadmill', [
    s({ head: [96, 30], neck: [96, 46], hip: [96, 88], sh: [96, 50], el: [110, 70], ha: [120, 88], el2: [82, 72], ha2: [74, 92], kn: [114, 114], ft: [130, 144], kn2: [82, 120], ft2: [70, 148] }),
    s({ head: [96, 30], neck: [96, 46], hip: [96, 88], sh: [96, 50], el: [84, 72], ha: [76, 92], el2: [108, 70], ha2: [118, 88], kn: [84, 120], ft: [72, 148], kn2: [112, 112], ft2: [126, 142] }),
  ], { treadmill: true }),
  bike: () => d('bike', [
    { head: [92, 40], neck: [96, 54], hip: [104, 88], sh: [98, 58], el: [118, 72], ha: [138, 78], el2: [112, 78], ha2: [132, 84], kn: [128, 104], ft: [122, 128], kn2: [112, 112], ft2: [104, 96] },
    { head: [92, 40], neck: [96, 54], hip: [104, 88], sh: [98, 58], el: [118, 72], ha: [138, 78], el2: [112, 78], ha2: [132, 84], kn: [112, 112], ft: [104, 96], kn2: [128, 104], ft2: [122, 128] },
  ], { bike: true }),
  jumping_jacks: () => d('jumping_jacks', [
    f({}),
    f({ head: [110, 24], neck: [110, 40], hip: [110, 80], sh: [110, 44], el: [84, 36], ha: [66, 18], el2: [136, 36], ha2: [154, 18], kn: [90, 110], ft: [72, 146], kn2: [130, 110], ft2: [148, 146] }),
  ]),
  arm_circles: () => d('arm_circles', [
    f({ el: [78, 58], ha: [54, 52], el2: [142, 58], ha2: [166, 52] }),
    f({ el: [84, 40], ha: [70, 20], el2: [136, 40], ha2: [150, 20] }),
    f({ el: [80, 76], ha: [58, 88], el2: [140, 76], ha2: [162, 88] }),
  ]),
  hamstring_stretch: () => d('hamstring_stretch', [
    { head: [76, 66], neck: [86, 78], hip: [104, 116], sh: [88, 82], el: [104, 100], ha: [124, 112], el2: [98, 104], ha2: [116, 118], kn: [140, 122], ft: [176, 126], kn2: [126, 130], ft2: [150, 146] },
    { head: [88, 84], neck: [96, 94], hip: [104, 116], sh: [98, 98], el: [118, 112], ha: [142, 120], el2: [112, 116], ha2: [134, 126], kn: [140, 122], ft: [176, 126], kn2: [126, 130], ft2: [150, 146] },
  ]),
  hip_flexor_stretch: () => d('hip_flexor_stretch', [
    { head: [104, 40], neck: [104, 56], hip: [104, 96], sh: [104, 60], el: [112, 82], ha: [114, 104], el2: [96, 82], ha2: [96, 104], kn: [132, 110], ft: [140, 150], kn2: [88, 128], ft2: [70, 148] },
    { head: [106, 46], neck: [106, 62], hip: [108, 104], sh: [106, 66], el: [114, 88], ha: [116, 110], el2: [98, 88], ha2: [98, 110], kn: [138, 114], ft: [144, 150], kn2: [86, 132], ft2: [66, 148] },
  ]),
  doorway_stretch: () => d('doorway_stretch', [
    s({ el: [128, 52], ha: [146, 44], kn: [124, 116], ft: [136, 150], kn2: [94, 118], ft2: [84, 148] }),
    s({ head: [104, 32], neck: [104, 48], hip: [102, 90], sh: [104, 52], el: [126, 54], ha: [146, 44], kn: [126, 116], ft: [138, 150], kn2: [92, 120], ft2: [80, 148] }),
  ], { frame: [[152, 10, 152, 150]] }),
  child_pose: () => d('child_pose', [
    { head: [64, 118], neck: [80, 112], hip: [132, 116], sh: [84, 112], el: [60, 128], ha: [34, 140], el2: [66, 134], ha2: [44, 146], kn: [128, 140], ft: [162, 146], kn2: [120, 144], ft2: [154, 150] },
    { head: [58, 122], neck: [76, 116], hip: [134, 118], sh: [80, 116], el: [54, 132], ha: [26, 142], el2: [60, 138], ha2: [36, 148], kn: [128, 140], ft: [162, 146], kn2: [120, 144], ft2: [154, 150] },
  ]),
  thruster: (e) => d('thruster', [
    { head: [100, 56], neck: [100, 70], hip: [90, 108], sh: [100, 74], el: [112, 84], ha: [118, 68], el2: [98, 86], ha2: [106, 70], kn: [124, 118], ft: [118, 150], kn2: [112, 120], ft2: [104, 150] },
    s({ el: [108, 42], ha: [108, 18], el2: [114, 42], ha2: [114, 18] }),
  ], { prop: propOf(e) }),
  burpee: () => d('burpee', [
    PLANK({}),
    { head: [88, 62], neck: [96, 74], hip: [104, 104], sh: [98, 78], el: [104, 100], ha: [110, 122], el2: [92, 100], ha2: [96, 122], kn: [126, 116], ft: [124, 150], kn2: [108, 118], ft2: [102, 150] },
    s({ head: [110, 22], neck: [110, 38], hip: [110, 78], sh: [110, 42], el: [92, 34], ha: [80, 14], el2: [128, 34], ha2: [140, 14], kn: [112, 108], ft: [116, 140], kn2: [104, 108], ft2: [100, 140] }),
  ]),
}

// ربط كل تمرين بحركته؛ الافتراضي حسب النمط لأي تمرين جديد.
const BY_ID: Record<string, string> = {
  bb_bench: 'bench', db_bench: 'bench', incline_db_press: 'incline_bench', pushup: 'pushup',
  machine_chest_press: 'machine_press', cable_fly: 'fly_standing', db_fly: 'fly_lying',
  pushup_plus: 'pushup', serratus_punch: 'punch', scap_pushup: 'scap_pushup',
  forearm_wall_slide: 'wall_slide', band_serratus_punch: 'punch',
  lat_pulldown: 'lat_pulldown', pullup: 'pullup', bb_row: 'row_bent', db_row: 'row_one',
  seated_cable_row: 'row_seated', band_row: 'row_seated', band_pulldown: 'band_pulldown',
  inverted_row: 'inverted_row', back_extension: 'back_extension', db_shrug: 'shrug',
  bb_shrug: 'shrug', cable_shrug: 'shrug', incline_db_shrug: 'incline_shrug',
  prone_y_raise: 'prone_y', farmers_carry: 'farmers', superman: 'superman',
  bird_dog: 'bird_dog', good_morning: 'hinge_bar',
  db_ohp: 'ohp', bb_ohp: 'ohp', machine_shoulder_press: 'machine_shoulder', pike_pushup: 'pike',
  lateral_raise: 'lateral', cable_lateral_raise: 'lateral', band_lateral_raise: 'lateral',
  face_pull: 'face_pull', reverse_fly: 'reverse_fly', band_pull_apart: 'pull_apart',
  reverse_pec_deck: 'pec_deck', cable_rear_fly: 'reverse_fly', prone_t_raise: 'prone_t',
  db_curl: 'curl', bb_curl: 'curl', hammer_curl: 'curl', cable_curl: 'curl', band_curl: 'curl',
  db_wrist_curl: 'wrist', reverse_wrist_curl: 'wrist_reverse', dead_hang: 'dead_hang',
  reverse_curl: 'curl',
  cable_pushdown: 'pushdown', oh_db_extension: 'oh_extension', skull_crusher: 'skull',
  bench_dip: 'bench_dip', diamond_pushup: 'pushup', band_pushdown: 'pushdown',
  bb_squat: 'squat', goblet_squat: 'goblet', bw_squat: 'squat_arms', leg_press: 'leg_press',
  rdl: 'rdl', db_rdl: 'rdl', hip_thrust: 'hip_thrust', glute_bridge: 'glute_bridge',
  split_squat: 'split_squat', db_lunge: 'lunge', leg_curl: 'leg_curl', leg_extension: 'leg_extension',
  calf_raise: 'calf', cable_hip_adduction: 'adduction_stand', copenhagen_plank: 'copenhagen',
  single_leg_calf_raise: 'calf_single', db_calf_raise: 'calf', bb_calf_raise: 'calf',
  seated_calf_raise: 'calf_seated', leg_press_calf: 'calf_press',
  machine_hip_adduction: 'adduction_machine', side_lying_adduction: 'side_lying_adduction',
  band_hip_adduction: 'adduction_stand', cossack_squat: 'cossack',
  plank: 'plank', side_plank: 'side_plank', russian_twist: 'russian_twist',
  cable_woodchopper: 'woodchopper', pallof_press: 'pallof', dead_bug: 'dead_bug',
  crunch: 'crunch', hanging_knee_raise: 'hanging_knee', cable_crunch: 'cable_crunch',
  bicycle_crunch: 'bicycle', heel_touches: 'heel_touches',
  treadmill_walk: 'treadmill', bike: 'bike', brisk_walk: 'walk', jumping_jacks: 'jumping_jacks',
  arm_circles: 'arm_circles', hip_hinge_drill: 'rdl', bw_squat_warmup: 'squat_arms',
  hamstring_stretch: 'hamstring_stretch', hip_flexor_stretch: 'hip_flexor_stretch',
  chest_doorway_stretch: 'doorway_stretch', child_pose: 'child_pose',
  db_thruster: 'thruster', burpee: 'burpee',
}

const BY_PATTERN: Record<string, string> = {
  h_push: 'pushup', v_push: 'ohp', h_pull: 'row_bent', v_pull: 'pullup', squat: 'squat_arms',
  hinge: 'rdl', lunge: 'lunge', calf: 'calf', chest_iso: 'fly_standing', lateral: 'lateral',
  rear_delt: 'reverse_fly', curl: 'curl', extension: 'pushdown', core: 'plank', shrug: 'shrug',
  adduction: 'adduction_stand', full: 'burpee', cardio: 'walk', warmup: 'arm_circles',
  mobility: 'child_pose',
}

export const DEMO_KEYS = Object.keys(BUILDERS)

export function demoFor(e: Exercise): Demo {
  const key = BY_ID[e.id] ?? BY_PATTERN[e.pattern] ?? 'squat_arms'
  return BUILDERS[key](e)
}
