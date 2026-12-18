export type FoodCat = 'protein' | 'dairy' | 'grains' | 'legumes' | 'fruit' | 'veg' | 'fats' | 'sweets' | 'drinks' | 'custom'
export interface Food {
  id: string
  ar: string
  en: string
  cat: FoodCat
  kcal: number | null // لكل 100 جم
  p: number | null
  c: number | null
  f: number | null
  fiber: number | null
  portions: { label: string; g: number }[]
  source?: 'usda' | 'user'
}
export const CAT_AR: Record<FoodCat, string> = {
  protein: 'بروتينات', dairy: 'ألبان', grains: 'نشويات', legumes: 'بقوليات', fruit: 'فواكه',
  veg: 'خضار', fats: 'دهون ومكسرات', sweets: 'حلويات ووجبات سريعة', drinks: 'مشروبات', custom: 'أطعمتي',
}
