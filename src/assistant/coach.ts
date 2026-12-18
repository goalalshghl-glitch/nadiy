// المساعد الرياضي: يعتمد على بيانات المستخدم ومحرك الحسابات والمراجع فقط.
// - الحسابات الحساسة من المحرك (لا يحسبها النموذج).
// - فحص الإسناد: أي رقم في الإجابة غير موجود في بيانات المستخدم يُعلَّم للمستخدم.
// - إجابات محلية (دون إنترنت) للأسئلة الأساسية، مبنية من المحرك مباشرة.
import type { Profile } from '../db/db'
import * as repo from '../db/repo'
import * as tr from '../db/training'
import * as nu from '../db/nutrition'
import * as pr from '../db/progress'
import { ageAt } from '../engine/body'
import { GOAL_AR } from '../engine/goals'
import { goalReview, weeklyTrend } from '../engine/progress'
import { getExercise } from '../workouts/library'
import { REFERENCES } from '../references/references'
import { getClient } from '../auth/supabase'

export async function buildContext(p: Profile) {
  const goal = await repo.activeGoal()
  const last = await repo.latestMeasurement()
  const { plan } = await nu.currentPlan(p, goal?.type ?? null)
  const t = repo.today()
  const eaten = nu.totals(await nu.dayLogs(t))
  const com = await pr.commitmentNow(p)
  const sessions = (await tr.doneSessions()).slice(0, 3)
  const recent = await Promise.all(sessions.map(async (s) => ({
    date: s.date, day: s.dayName, effort: s.effort, pain: s.pain,
    exercises: s.items.filter((i) => i.status !== 'todo').map((i) => getExercise(i.exerciseId).ar),
    sets: (await tr.setsFor(s.id)).length,
  })))
  const tp = await tr.activePlan()
  const nextKey = tp ? await tr.nextDayKey(tp) : null
  const nextDay = tp?.days.find((d) => d.key === nextKey)
  const weights = await pr.weightSeries()
  const trend = weights.length ? weeklyTrend(weights, 28, t) : null
  return {
    user: { name: p.name, age: ageAt(p.birthDate).years, sex: p.sex, heightCm: p.heightCm, experience: p.experience, trainingDaysPerWeek: p.trainingDays, activity: p.activity, gym: p.gymType },
    goal: goal ? { type: GOAL_AR[goal.type], targetWeightKg: goal.targetWeightKg, since: goal.startDate } : null,
    weight: last ? { kg: last.weightKg, date: last.date, trendKgPerWeek: trend } : null,
    goalReview: goal ? goalReview(goal.type, trend, last?.weightKg ?? null, goal.targetWeightKg, ageAt(p.birthDate).years >= 18) : null,
    nutritionPlan: plan.status === 'ok'
      ? { kcal: plan.kcal, proteinG: plan.proteinG, carbG: plan.carbG, fatG: plan.fatG, method: plan.method, steps: plan.steps, warnings: plan.warnings, limitations: plan.limitations, references: plan.refIds }
      : { status: plan.status, missing: plan.missing },
    today: { date: t, eaten },
    commitment: { trained: com.result.trained, target: com.config.targetDays, remaining: com.result.remaining, compliancePct: com.result.compliance == null ? null : Math.round(com.result.compliance * 100), absent: com.result.absent, paused: com.result.paused, isPaused: com.result.isPaused, expectedEnd: com.result.expectedEnd },
    nextWorkout: nextDay ? { name: nextDay.name, items: nextDay.items.map((i) => ({ exercise: getExercise(i.exerciseId).ar, sets: i.sets, reps: `${i.repsMin}-${i.repsMax}`, restSec: i.restSec })) } : null,
    recentSessions: recent,
    references: Object.values(REFERENCES).map((r) => ({ id: r.id, source: r.authority, ages: r.ageRange, says: r.extracted, limits: r.evidenceLimits })),
  }
}
export type CoachContext = Awaited<ReturnType<typeof buildContext>>

const toLatin = (s: string) => s.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[٫]/g, '.')

/** الأرقام في الإجابة التي لا تظهر في السياق (تجاهل الأعداد الصغيرة 0–12 والنسب الشائعة) */
export function ungroundedNumbers(answer: string, context: unknown): string[] {
  const ctx = toLatin(JSON.stringify(context))
  const nums = new Set<string>()
  for (const m of toLatin(answer).matchAll(/\d+(?:\.\d+)?/g)) {
    const v = m[0]
    if (Number(v) <= 12) continue
    const plain = String(Number(v))
    if (!ctx.includes(v) && !ctx.includes(plain)) nums.add(v)
  }
  return [...nums]
}

export type Intent = 'nutrition' | 'workout' | 'commitment' | 'progress'
export const QUICK: { intent: Intent; q: string }[] = [
  { intent: 'nutrition', q: 'اشرح لي خطتي الغذائية' },
  { intent: 'workout', q: 'وش تمريني الجاي؟' },
  { intent: 'commitment', q: 'حلل التزامي' },
  { intent: 'progress', q: 'كيف تقدمي؟' },
]

/** إجابة محلية حتمية من المحرك — تعمل دون إنترنت */
export function localAnswer(intent: Intent, c: CoachContext): string {
  if (intent === 'nutrition') {
    const n = c.nutritionPlan
    if (!('kcal' in n) || !n.steps) return `لا أستطيع حساب خطتك قبل إكمال البيانات: ${('missing' in n ? n.missing ?? [] : []).join('، ')}.`
    const steps = n.steps!.map((s) => `• ${s.label}: ${s.value} — ${s.rule}`).join('\n')
    return `هدفك اليومي ${n.kcal} سعرة: بروتين ${n.proteinG} جم، كربوهيدرات ${n.carbG} جم، دهون ${n.fatG} جم.\n\nطريقة الحساب:\n${steps}\n\nسجّلت اليوم ${c.today.eaten.kcal} سعرة و${c.today.eaten.p} جم بروتين.${n.warnings?.length ? '\n\nتنبيه: ' + n.warnings.join(' ') : ''}`
  }
  if (intent === 'workout') {
    if (!c.nextWorkout) return 'لا يوجد جدول بعد. افتح صفحة التمارين ليُولَّد جدولك.'
    const last = c.recentSessions[0]
    return `تمرينك القادم: ${c.nextWorkout.name}\n${c.nextWorkout.items.map((i) => `• ${i.exercise}: ${i.sets} × ${i.reps} (راحة ${i.restSec} ث)`).join('\n')}${last?.pain ? '\n\nسجّلت ألمًا في آخر جلسة: خفّف الحمل أو استبدل التمرين المتأثر.' : last?.effort === 'very_hard' ? '\n\nآخر جلسة كانت صعبة جدًا: لا تزد الأوزان اليوم.' : ''}`
  }
  if (intent === 'commitment') {
    const k = c.commitment
    return `أنجزت ${k.trained} من ${k.target} يوم تدريب، والباقي ${k.remaining}.${k.compliancePct != null ? ` التزامك ${k.compliancePct}% من الأيام المقررة.` : ''}${k.absent ? ` أيام الغياب: ${k.absent}.` : ''}${k.paused ? ` أيام التوقف: ${k.paused} (لا تُحسب غيابًا).` : ''}${k.isPaused ? ' الخطة متوقفة حاليًا.' : k.expectedEnd ? ` الموعد المتوقع لإكمال الهدف: ${k.expectedEnd}.` : ''}`
  }
  const w = c.weight
  if (!w) return 'سجّل وزنك أولًا لأتابع تقدمك.'
  return `آخر وزن: ${w.kg} كجم (${w.date}).${w.trendKgPerWeek != null ? ` معدل التغير: ${w.trendKgPerWeek} كجم أسبوعيًا خلال آخر 4 أسابيع.` : ' أحتاج 3 قياسات على مدى 10 أيام لحساب المعدل.'}${c.goalReview ? '\n\n' + c.goalReview : ''}`
}

export interface ChatMsg { role: 'user' | 'assistant'; text: string; local?: boolean; ungrounded?: string[] }

export async function askCoach(question: string, history: ChatMsg[], context: CoachContext): Promise<string> {
  const c = getClient()
  if (!c || import.meta.env.VITE_COACH_ENABLED !== 'true') throw new Error('المساعد الذكي (الأسئلة المكتوبة) غير مُفعّل حاليًا. الأسئلة السريعة تعمل مجانًا ودون إنترنت.')
  if (!navigator.onLine) throw new Error('المساعد الذكي يحتاج إنترنت. الأسئلة السريعة تعمل دون اتصال.')
  const supabase = await c
  const { data: s } = await supabase.auth.getSession()
  if (!s.session) throw new Error('سجّل الدخول من الإعدادات لاستخدام المساعد الذكي.')
  const { data, error } = await supabase.functions.invoke('coach', {
    body: { question: question.slice(0, 1000), history: history.slice(-6).map((m) => ({ role: m.role, text: m.text.slice(0, 2000) })), context },
  })
  if (error) throw new Error('تعذّر الوصول للمساعد: ' + error.message)
  if (data?.error) throw new Error(data.error)
  return String(data?.answer ?? '')
}
