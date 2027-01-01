// العضلات ومجموعات التمارين — معرّفات ثابتة تستخدمها المكتبة والخريطة والإحصائيات.

export type Muscle =
  | 'chest' | 'front_delts' | 'side_delts' | 'rear_delts' | 'traps'
  | 'lats' | 'upper_back' | 'lower_back'
  | 'biceps' | 'triceps' | 'forearms'
  | 'abs' | 'obliques' | 'serratus'
  | 'glutes' | 'quads' | 'hamstrings' | 'adductors' | 'calves'

export const MUSCLE_AR: Record<Muscle, string> = {
  chest: 'الصدر',
  front_delts: 'الكتف الأمامي',
  side_delts: 'الكتف الجانبي',
  rear_delts: 'الكتف الخلفي',
  traps: 'الترابيس',
  lats: 'الظهر العريض',
  upper_back: 'منتصف الظهر',
  lower_back: 'أسفل الظهر',
  biceps: 'البايسبس',
  triceps: 'الترايسبس',
  forearms: 'الساعد',
  abs: 'البطن',
  obliques: 'الخواصر',
  serratus: 'المنشارية',
  glutes: 'الألوية',
  quads: 'الفخذ الأمامي',
  hamstrings: 'الفخذ الخلفي',
  adductors: 'الفخذ الداخلي',
  calves: 'السمانة',
}

export type Group =
  | 'chest' | 'back' | 'shoulders' | 'biceps' | 'triceps' | 'legs' | 'abs'
  | 'full_body' | 'conditioning' | 'warmup' | 'mobility'

export const GROUP_AR: Record<Group, string> = {
  chest: 'الصدر',
  back: 'الظهر',
  shoulders: 'الكتف',
  biceps: 'البايسبس',
  triceps: 'الترايسبس',
  legs: 'الأرجل',
  abs: 'البطن',
  full_body: 'الجسم كامل',
  conditioning: 'اللياقة',
  warmup: 'الإحماء',
  mobility: 'المرونة والتعافي',
}

export type Equipment =
  | 'bodyweight' | 'dumbbell' | 'barbell' | 'cable' | 'machine' | 'bench'
  | 'pullup_bar' | 'band' | 'kettlebell' | 'treadmill' | 'bike'

// نفس النصوص المستخدمة في الملف الشخصي (labels.EQUIPMENT)
export const EQUIP_AR: Record<Equipment, string> = {
  bodyweight: 'وزن الجسم',
  dumbbell: 'دمبلز',
  barbell: 'بار وأوزان',
  cable: 'أجهزة كيبل',
  machine: 'أجهزة موجهة',
  bench: 'بنش',
  pullup_bar: 'عقلة',
  band: 'أحبال مقاومة',
  kettlebell: 'كيتلبل',
  treadmill: 'سير جري',
  bike: 'دراجة ثابتة',
}

const AR_TO_EQUIP = Object.fromEntries(Object.entries(EQUIP_AR).map(([k, v]) => [v, k])) as Record<string, Equipment>

/** الأدوات المتاحة للمستخدم حسب نوع النادي واختياراته */
export function availableEquipment(gymType: 'full_gym' | 'home_basic' | 'bodyweight', selected: string[]): Set<Equipment> {
  if (gymType === 'full_gym') return new Set(Object.keys(EQUIP_AR) as Equipment[])
  const s = new Set<Equipment>(['bodyweight'])
  for (const a of selected) if (AR_TO_EQUIP[a]) s.add(AR_TO_EQUIP[a])
  return s
}
