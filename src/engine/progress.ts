// إحصائيات التقدم: اتجاه الوزن، مقارنة الفترات، مراجعة الهدف.
import type { GoalType } from './goals'

export interface Pt { date: string; v: number }
const DAY = 86400000
const t = (d: string) => new Date(d + 'T12:00:00').getTime()

/** ميل الانحدار الخطي بالكيلو/أسبوع — يحتاج 3 نقاط على الأقل تمتد 10 أيام */
export function weeklyTrend(points: Pt[], days = 28, today?: string): number | null {
  const end = today ? t(today) : Math.max(...points.map((p) => t(p.date)))
  const ps = points.filter((p) => t(p.date) > end - days * DAY && t(p.date) <= end)
  if (ps.length < 3) return null
  const xs = ps.map((p) => (t(p.date) - end) / DAY)
  if (Math.max(...xs) - Math.min(...xs) < 10) return null
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length
  const my = ps.reduce((a, p) => a + p.v, 0) / ps.length
  const num = xs.reduce((a, x, k) => a + (x - mx) * (ps[k].v - my), 0)
  const den = xs.reduce((a, x) => a + (x - mx) ** 2, 0)
  return Math.round((num / den) * 7 * 100) / 100
}

/** متوسط متحرك 7 أيام (حسب التاريخ، لا عدد النقاط) */
export function movingAvg(points: Pt[], days = 7): Pt[] {
  const s = [...points].sort((a, b) => a.date.localeCompare(b.date))
  return s.map((p) => {
    const w = s.filter((q) => t(q.date) <= t(p.date) && t(q.date) > t(p.date) - days * DAY)
    return { date: p.date, v: Math.round((w.reduce((a, q) => a + q.v, 0) / w.length) * 10) / 10 }
  })
}

/** مراجعة الهدف حسب الاتجاه الفعلي — توصية نصية، لا تغيير تلقائي */
export function goalReview(goal: GoalType, trend: number | null, weightKg: number | null, target: number | null, isAdult: boolean): string | null {
  if (weightKg != null && target != null) {
    if ((goal === 'cut' && weightKg <= target) || (goal === 'muscle' && weightKg >= target))
      return 'وصلت لوزنك المستهدف — راجع هدفك: المحافظة أو هدف جديد.'
  }
  if (trend == null || weightKg == null || !isAdult) return null
  const pct = (trend / weightKg) * 100
  if (goal === 'cut') {
    if (pct < -1) return `تنزل ${Math.abs(trend)} كجم أسبوعيًا — أسرع من 1% من وزنك. فكّر بزيادة السعرات قليلًا للحفاظ على العضلات.`
    if (trend >= 0) return 'وزنك لم ينزل خلال الأسابيع الأخيرة رغم هدف التنشيف. راجع دقة التسجيل أو أعد حساب الخطة.'
  }
  if (goal === 'muscle') {
    if (pct > 0.75) return `تزيد ${trend} كجم أسبوعيًا — أسرع من المتوقع لبناء العضلات؛ قد يكون الفائض كبيرًا.`
    if (trend <= 0) return 'وزنك لا يزيد مع هدف بناء العضلات. تأكد أنك تصل لهدف السعرات.'
  }
  if ((goal === 'maintain' || goal === 'recomp') && Math.abs(pct) > 0.5) return `وزنك يتغير ${trend > 0 ? '+' : ''}${trend} كجم أسبوعيًا مع هدف المحافظة — راجع السعرات.`
  return null
}

export function isoWeekStart(d: string): string {
  // الأسبوع يبدأ الأحد
  const x = new Date(d + 'T12:00:00')
  x.setDate(x.getDate() - x.getDay())
  const p = (k: number) => String(k).padStart(2, '0')
  return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`
}
