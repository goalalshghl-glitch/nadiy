// نظام الالتزام — مستقل عن التاريخ العادي: يُحسب من أيام التدريب الفعلية، لا من مرور الأيام.
// أيام التوقف المؤقت منفصلة ولا تُحتسب غيابًا، والراحة المقررة ليست غيابًا، والإنجاز لا يُحذف.

export type DayStatus = 'trained' | 'rest' | 'absent' | 'paused' | 'today' | 'future'

export interface Pause { start: string; end: string | null }

export interface CommitmentInput {
  startDate: string // YYYY-MM-DD
  targetDays: number // أيام تدريب فعلية مطلوبة
  weekdays: number[] // أيام التدريب المقررة 0=الأحد … 6=السبت
  trainedDates: Iterable<string>
  pauses: Pause[]
  today: string
}

export interface CommitmentResult {
  elapsedDays: number // منذ البداية حتى أمس (+ اليوم إن تدرب)
  trained: number
  rest: number
  absent: number
  paused: number
  remaining: number
  compliance: number | null // المنجز ÷ المقرر (بدون التوقف)
  expectedEnd: string | null
  isPaused: boolean
  done: boolean
  days: { date: string; status: DayStatus }[]
}

export function addDays(d: string, n: number): string {
  const x = new Date(d + 'T12:00:00')
  x.setDate(x.getDate() + n)
  const p = (k: number) => String(k).padStart(2, '0')
  return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`
}
const weekday = (d: string) => new Date(d + 'T12:00:00').getDay()

export function inPause(d: string, pauses: Pause[], today: string): boolean {
  return pauses.some((p) => d >= p.start && d <= (p.end ?? today))
}

/** توزيع أيام التدريب على الأسبوع (يبدأ الأحد) بأكبر تباعد ممكن */
export function defaultWeekdays(n: number): number[] {
  const k = Math.max(1, Math.min(7, Math.round(n)))
  const map: Record<number, number[]> = { 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 6], 7: [0, 1, 2, 3, 4, 5, 6] }
  return map[k]
}

export function computeCommitment(i: CommitmentInput): CommitmentResult {
  const trainedSet = new Set(i.trainedDates)
  const wd = new Set(i.weekdays)
  const days: CommitmentResult['days'] = []
  let trained = 0, rest = 0, absent = 0, paused = 0
  for (let d = i.startDate; d <= i.today; d = addDays(d, 1)) {
    let s: DayStatus
    if (trainedSet.has(d)) s = 'trained' // التدريب يُحتسب حتى لو كان يوم راحة
    else if (inPause(d, i.pauses, i.today)) s = 'paused'
    else if (d === i.today) s = 'today'
    else if (wd.has(weekday(d))) s = 'absent'
    else s = 'rest'
    if (s === 'trained') trained++
    else if (s === 'rest') rest++
    else if (s === 'absent') absent++
    else if (s === 'paused') paused++
    days.push({ date: d, status: s })
  }
  const remaining = Math.max(0, i.targetDays - trained)
  const scheduled = trained + absent
  const isPaused = i.pauses.some((p) => p.end == null && p.start <= i.today)
  // الموعد المتوقع: بالترتيب على الأيام المقررة القادمة (من الغد، أو اليوم إن لم يتدرب بعد)
  let expectedEnd: string | null = null
  if (remaining === 0) expectedEnd = [...trainedSet].sort().at(-1) ?? i.today
  else if (wd.size && !isPaused) {
    let left = remaining
    let d = trainedSet.has(i.today) ? addDays(i.today, 1) : i.today
    for (let guard = 0; guard < 3660 && left > 0; guard++, d = addDays(d, 1)) if (wd.has(weekday(d))) { left--; if (!left) expectedEnd = d }
  }
  return {
    elapsedDays: days.length, trained, rest, absent, paused, remaining,
    compliance: scheduled ? trained / scheduled : null,
    expectedEnd, isPaused, done: remaining === 0, days,
  }
}
