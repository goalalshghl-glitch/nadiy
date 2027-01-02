// عروض الحركة من ملف الشخصية الجاهز nadiy-character.glb (Microsoft Rocketbox، MIT).
// الحركات العشر الموجودة في الملف فقط، وكاميراتها من جدول START-HERE.md.
// لا تُربط حركة بتمرين مختلف الأداة أو الطبيعة حتى لا تكون مضللة.
export type GlbDemo = {
  clip: string
  camera: [number, number, number]
  lookAt: [number, number, number]
}

const CLIPS: Record<string, Omit<GlbDemo, 'clip'>> = {
  squat: { camera: [2.74, 1.5, 3.31], lookAt: [0, 0.9, 0.05] },
  pushup: { camera: [3.84, 1.42, 1.83], lookAt: [0, 0.29, 0.12] },
  lunge: { camera: [3.77, 1.4, 1.95], lookAt: [0, 0.88, -0.05] },
  plank: { camera: [3.84, 1.42, 1.83], lookAt: [0, 0.29, 0.12] },
  'glute-bridge': { camera: [3.84, 1.42, 1.83], lookAt: [0, 0.29, 0.12] },
  crunch: { camera: [3.84, 1.42, 1.83], lookAt: [0, 0.29, 0.12] },
  'jumping-jack': { camera: [1.06, 1.48, 4.97], lookAt: [0, 1.04, 0] },
  'mountain-climber': { camera: [3.84, 1.42, 1.83], lookAt: [0, 0.29, 0.12] },
  'high-knees': { camera: [2.74, 1.5, 3.31], lookAt: [0, 0.9, 0.05] },
  'calf-raise': { camera: [2.74, 1.5, 3.31], lookAt: [0, 0.9, 0.05] },
}

// ربط صريح: تمرين المكتبة ← حركة مطابقة لطبيعته وأداته فعلًا.
// تمارين اللانج ومتسلق الجبال ورفع الركب ليست في المكتبة بوزن الجسم،
// فحركاتها في الملف غير مربوطة حتى لا تُعرض على تمرين مختلف.
const BY_EXERCISE: Record<string, string> = {
  bw_squat: 'squat',
  bw_squat_warmup: 'squat',
  pushup: 'pushup',
  plank: 'plank',
  glute_bridge: 'glute-bridge',
  crunch: 'crunch',
  jumping_jacks: 'jumping-jack',
  calf_raise: 'calf-raise',
}

export function glbDemoFor(exerciseId: string): GlbDemo | null {
  const clip = BY_EXERCISE[exerciseId]
  if (!clip) return null
  return { clip, ...CLIPS[clip] }
}

export const GLB_DEMO_EXERCISE_IDS = Object.keys(BY_EXERCISE)
