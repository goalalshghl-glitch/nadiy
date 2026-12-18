import { describe, expect, it } from 'vitest'
import { addDays, computeCommitment, defaultWeekdays } from './commitment'
import { goalReview, movingAvg, weeklyTrend } from './progress'

const ALL = [0, 1, 2, 3, 4, 5, 6]
const days = (start: string, n: number) => Array.from({ length: n }, (_, i) => addDays(start, i))

describe('نظام الالتزام', () => {
  it('مثال البرومبت: 90 يومًا، أنجز 67 ثم توقف 3 أيام → يبقى 67 والتوقف منفصل ويستأنف', () => {
    const start = '2026-01-01'
    const trained = days(start, 67)
    const pauseStart = addDays(start, 67)
    const r = computeCommitment({ startDate: start, targetDays: 90, weekdays: ALL, trainedDates: trained, pauses: [{ start: pauseStart, end: addDays(pauseStart, 2) }], today: addDays(start, 70) })
    expect(r.trained).toBe(67)
    expect(r.paused).toBe(3)
    expect(r.absent).toBe(0)
    expect(r.remaining).toBe(23)
    expect(r.compliance).toBe(1)
    expect(r.expectedEnd).toBe(addDays(start, 70 + 22))
  })
  it('الراحة المقررة ليست غيابًا، والغياب يوم تدريب مقرر بلا تدريب', () => {
    // 2026-12-13 أحد … 2026-12-19 سبت؛ أيام التدريب أحد/ثلاثاء/خميس
    const r = computeCommitment({ startDate: '2026-12-13', targetDays: 36, weekdays: [0, 2, 4], trainedDates: ['2026-12-13', '2026-12-17'], pauses: [], today: '2026-12-20' })
    expect(r.trained).toBe(2); expect(r.absent).toBe(1); expect(r.rest).toBe(4)
    expect(r.compliance).toBeCloseTo(2 / 3)
  })
  it('التدريب في يوم راحة يُحتسب', () => {
    const r = computeCommitment({ startDate: '2026-12-13', targetDays: 10, weekdays: [0], trainedDates: ['2026-12-14'], pauses: [], today: '2026-12-15' })
    expect(r.trained).toBe(1); expect(r.absent).toBe(1)
  })
  it('اليوم الحالي لا يُعد غيابًا قبل انتهائه', () => {
    const r = computeCommitment({ startDate: '2026-12-18', targetDays: 10, weekdays: ALL, trainedDates: [], pauses: [], today: '2026-12-18' })
    expect(r.absent).toBe(0); expect(r.days[0].status).toBe('today')
  })
  it('أثناء التوقف لا يوجد موعد متوقع، والأيام لا تُحتسب غيابًا', () => {
    const r = computeCommitment({ startDate: '2026-12-01', targetDays: 30, weekdays: ALL, trainedDates: ['2026-12-01'], pauses: [{ start: '2026-12-02', end: null }], today: '2026-12-10' })
    expect(r.isPaused).toBe(true); expect(r.expectedEnd).toBeNull(); expect(r.absent).toBe(0); expect(r.paused).toBe(9)
  })
  it('الموعد المتوقع يتبع أيام التدريب المقررة فقط', () => {
    // الجمعة 18 ديسمبر، باقي 2، الأيام أحد/خميس → الأحد 20 ثم الخميس 24
    const r = computeCommitment({ startDate: '2026-12-18', targetDays: 2, weekdays: [0, 4], trainedDates: [], pauses: [], today: '2026-12-18' })
    expect(r.expectedEnd).toBe('2026-12-24')
  })
  it('اكتمال الهدف', () => {
    const r = computeCommitment({ startDate: '2026-12-01', targetDays: 2, weekdays: ALL, trainedDates: ['2026-12-01', '2026-12-02'], pauses: [], today: '2026-12-05' })
    expect(r.done).toBe(true); expect(r.remaining).toBe(0)
  })
  it('توزيع أيام التدريب الافتراضي', () => {
    expect(defaultWeekdays(3)).toEqual([0, 2, 4]); expect(defaultWeekdays(9)).toHaveLength(7)
  })
})

describe('الإحصائيات', () => {
  const pts = (vals: number[], start = '2026-11-20', step = 3) => vals.map((v, i) => ({ date: addDays(start, i * step), v }))
  it('اتجاه الوزن الأسبوعي (انحدار خطي)', () => {
    expect(weeklyTrend(pts([80, 79.7, 79.4, 79.1, 78.8, 78.5, 78.2, 77.9, 77.6]), 28)).toBeCloseTo(-0.7, 1)
  })
  it('لا اتجاه مع بيانات قليلة أو مدة قصيرة', () => {
    expect(weeklyTrend(pts([80, 79]))).toBeNull()
    expect(weeklyTrend(pts([80, 79.9, 79.8], '2026-12-01', 1))).toBeNull()
  })
  it('المتوسط المتحرك 7 أيام', () => {
    const m = movingAvg([{ date: '2026-12-01', v: 80 }, { date: '2026-12-03', v: 82 }, { date: '2026-12-10', v: 84 }])
    expect(m.map((x) => x.v)).toEqual([80, 81, 84])
  })
  it('مراجعة الهدف', () => {
    expect(goalReview('cut', -1.2, 80, null, true)).toContain('أسرع')
    expect(goalReview('cut', 0.1, 80, null, true)).toContain('لم ينزل')
    expect(goalReview('cut', -0.5, 80, null, true)).toBeNull()
    expect(goalReview('muscle', -0.1, 70, null, true)).toContain('لا يزيد')
    expect(goalReview('cut', -0.5, 75, 76, true)).toContain('وصلت')
    expect(goalReview('cut', 0.5, 60, null, false)).toBeNull()
  })
})
