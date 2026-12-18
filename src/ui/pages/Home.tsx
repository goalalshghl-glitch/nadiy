import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Apple, Sparkles as Spark, CalendarCheck, Dumbbell, Play, Settings as SettingsIcon, Plus, Scale, Sparkles, Target, TrendingDown, TrendingUp } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { Goal, Measurement, Profile } from '../../db/db'
import * as repo from '../../db/repo'
import * as tr from '../../db/training'
import { getExercise } from '../../workouts/library'
import * as nu from '../../db/nutrition'
import * as pr from '../../db/progress'
import { usePlan, MACRO_COLORS } from './nutrition/hooks'
import { assessBmi, daysBetween, weightGoalProgress } from '../../engine/body'
import { GOAL_AR } from '../../engine/goals'
import { Avatar, Note, Num, Ring, Sheet } from '../components/ui'
import { MeasurementForm } from '../components/forms'
import { fmtDate, relDays } from '../labels'

function greeting(h = new Date().getHours()) {
  if (h < 12) return 'صباح الخير'
  return 'مساء الخير'
}

// اقتراح واحد لليوم — قواعد بسيطة وحقيقية مبنية على بيانات المستخدم
export function suggestion(p: Profile, ms: Measurement[], g: Goal | undefined, now = new Date()): string {
  const last = ms[0]
  if (!last) return 'سجّل وزنك الحالي لنبدأ متابعة تقدمك.'
  const since = daysBetween(last.date, now)
  if (since >= 7) return `آخر قياس لوزنك كان ${relDays(since)}. سجّل قياسًا جديدًا — صباحًا وقبل الأكل للدقة.`
  if (!ms.some((m) => m.waistCm != null)) return 'أضف قياس الخصر؛ يعطي صورة أوضح من الوزن وحده.'
  if (!p.avatar) return 'أضف صورة شخصية من صفحة ملفي.'
  if (!g) return 'حدد هدفك الرياضي من صفحة ملفي.'
  return 'وزن نفسك بنفس الظروف كل مرة (نفس الوقت وقبل الأكل) لتكون المقارنة دقيقة.'
}

export default function Home({ profile }: { profile: Profile }) {
  const ms = useLiveQuery(repo.listMeasurements, [], [] as Measurement[])
  const goal = useLiveQuery(repo.activeGoal, [])
  const [open, setOpen] = useState(false)
  const { plan } = usePlan(profile)
  const com = useLiveQuery(() => pr.commitmentNow(profile), [profile])
  const lastSession = useLiveQuery(async () => (await tr.doneSessions())[0], [])
  const eaten = useLiveQuery(async () => nu.totals(await nu.dayLogs(repo.today())), [], { kcal: 0, p: 0, c: 0, f: 0 })
  const today = useLiveQuery(async () => {
    const active = await tr.activeSession()
    if (active) return { name: active.dayName, active: true, items: active.items.map((i) => i.exerciseId), done: 0 }
    const plan = await tr.activePlan()
    if (!plan) return null
    const key = await tr.nextDayKey(plan)
    const d = plan.days.find((x) => x.key === key)!
    return { name: d.name, active: false, items: d.items.map((i) => i.exerciseId), done: (await tr.doneSessions()).length }
  }, [], null)

  const last = ms[0]
  const prev = ms[1]
  const delta = last && prev ? Math.round((last.weightKg - prev.weightKg) * 10) / 10 : null
  const progress = goal && last && goal.startWeightKg && goal.targetWeightKg ? weightGoalProgress(goal.startWeightKg, last.weightKg, goal.targetWeightKg) : null
  const bmiA = last ? assessBmi({ weightKg: last.weightKg, heightCm: profile.heightCm, birthDate: profile.birthDate, sex: profile.sex }) : null

  return (
    <div className="page">
      <header className="row between">
        <div className="row">
          <Avatar name={profile.name} src={profile.avatar} />
          <div>
            <div className="faint">{greeting()}</div>
            <div className="mid">{profile.name}</div>
          </div>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <Link to="/coach" className="icon-btn" aria-label="المساعد" style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}><Spark size={18} /></Link>
          <Link to="/settings" className="icon-btn" aria-label="الإعدادات"><SettingsIcon size={18} /></Link>
        </div>
      </header>

      {/* الهدف والتقدم */}
      <section className="card accent row between">
        <div className="stack" style={{ gap: 4 }}>
          <div className="row small" style={{ gap: 6, fontWeight: 600 }}><Target size={16} /> هدفك الحالي</div>
          <div className="mid">{goal ? GOAL_AR[goal.type] : 'لا يوجد هدف'}</div>
          {goal && <div className="faint">منذ {fmtDate(goal.startDate)}</div>}
          {goal?.targetWeightKg && <div className="small">المستهدف: <Num v={goal.targetWeightKg} /> كجم</div>}
          {goal && !goal.targetWeightKg && <div className="small">نتابع القياسات والأداء بدل رقم الوزن</div>}
        </div>
        {progress != null && (
          <Ring value={progress} size={88} track="rgba(23,29,27,.15)" color="#171D1B">
            <span className="num" style={{ fontSize: 20 }}>{Math.round(progress * 100)}%</span>
          </Ring>
        )}
      </section>

      {/* تمرين اليوم */}
      <Link to={today?.active ? '/train/session' : '/train'} className="card row between" style={{ textDecoration: 'none', color: 'inherit' }}>
        <div className="stack" style={{ gap: 2, minWidth: 0 }}>
          <div className="card-label row" style={{ gap: 6 }}><Dumbbell size={16} /> {today?.active ? 'جلسة جارية' : 'تمرين اليوم'}</div>
          <div className="mid">{today ? today.name : 'جهّز جدولك'}</div>
          {today && <div className="faint" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{today.items.map(getExercise).filter((e) => !['warmup', 'mobility'].includes(e.pattern)).map((e) => e.ar).join(' · ')}</div>}
          {today && !today.active && <div className="faint">جلسات منجزة: <span className="num">{today.done}</span></div>}
        </div>
        <span className="icon-btn" style={{ background: 'var(--accent)', color: 'var(--accent-ink)', flex: 'none' }}><Play size={18} /></span>
      </Link>

      {/* الالتزام */}
      {com && (
        <Link to="/progress" className="card row between" style={{ textDecoration: 'none', color: 'inherit' }}>
          <div className="stack" style={{ gap: 2 }}>
            <div className="card-label row" style={{ gap: 6 }}><CalendarCheck size={16} /> أيام الالتزام</div>
            <div className="mid"><span className="num">{com.result.trained}</span> <span className="faint">/ <span className="num">{com.config.targetDays}</span> يوم تدريب</span></div>
            <div className="faint">{com.result.isPaused ? 'الخطة متوقفة مؤقتًا' : com.result.compliance != null ? <>الالتزام <span className="num">{Math.round(com.result.compliance * 100)}%</span></> : 'ابدأ أول جلسة'}{lastSession?.effort ? ` · آخر جلسة: ${({ easy: 'سهلة', ok: 'مناسبة', hard: 'صعبة', very_hard: 'صعبة جدًا' } as const)[lastSession.effort]}` : ''}</div>
          </div>
          <Ring value={com.result.trained / com.config.targetDays} size={60} stroke={6}><span className="num" style={{ fontSize: 13 }}>{Math.round((com.result.trained / com.config.targetDays) * 100)}%</span></Ring>
        </Link>
      )}
      {lastSession && (lastSession.pain || lastSession.effort === 'very_hard') && (
        <Note kind="warn">{lastSession.pain ? 'سجّلت ألمًا في آخر جلسة: خفّف الحمل أو استبدل التمرين المتأثر، وراجع مختصًا إن استمر.' : 'آخر جلسة كانت صعبة جدًا: امنح جسمك راحة كافية؛ لن يقترح التطبيق زيادة الحمل حتى يتحسن التعافي.'}</Note>
      )}

      {/* التغذية اليوم */}
      <Link to="/nutrition" className="card stack" style={{ textDecoration: 'none', color: 'inherit', gap: 8 }}>
        <div className="card-label row" style={{ gap: 6 }}><Apple size={16} /> تغذية اليوم</div>
        {plan?.status === 'ok' ? (
          <div className="grid2">
            <div className="row" style={{ gap: 10 }}>
              <Ring value={eaten.kcal / plan.kcal!} size={56} stroke={6}><span className="num" style={{ fontSize: 12 }}>{Math.round((eaten.kcal / plan.kcal!) * 100)}%</span></Ring>
              <div><div className="mid num">{eaten.kcal}</div><div className="faint">من <span className="num">{plan.kcal}</span> سعرة</div></div>
            </div>
            <div className="row" style={{ gap: 10 }}>
              <Ring value={eaten.p / plan.proteinG!} size={56} stroke={6} color={MACRO_COLORS.p}><span className="num" style={{ fontSize: 12 }}>{Math.round((eaten.p / plan.proteinG!) * 100)}%</span></Ring>
              <div><div className="mid num">{eaten.p}</div><div className="faint">من <span className="num">{plan.proteinG}</span> جم بروتين</div></div>
            </div>
          </div>
        ) : <div className="muted small">{plan?.status === 'needs_data' ? 'أكمل بياناتك لحساب احتياجك.' : 'افتح صفحة التغذية.'}</div>}
      </Link>

      {/* الوزن */}
      <section className="card stack">
        <div className="row between">
          <div className="card-label row" style={{ gap: 6 }}><Scale size={16} /> الوزن الحالي</div>
          <button className="btn btn-primary btn-sm" onClick={() => setOpen(true)}><Plus size={16} /> تسجيل</button>
        </div>
        {last ? (
          <>
            <div className="row" style={{ alignItems: 'baseline', gap: 8 }}>
              <span className="big"><Num v={last.weightKg} /></span><span className="muted">كجم</span>
              {delta != null && delta !== 0 && (
                <span className="chip" style={{ marginInlineStart: 'auto' }}>
                  {delta < 0 ? <TrendingDown size={14} /> : <TrendingUp size={14} />}
                  <span className="num">{delta > 0 ? '+' : ''}{delta}</span> عن القياس السابق
                </span>
              )}
            </div>
            <div className="faint">آخر قياس: {fmtDate(last.date)} · {relDays(daysBetween(last.date, new Date()))}</div>
          </>
        ) : <p className="muted">لا توجد قياسات بعد.</p>}
      </section>

      {/* ملخص الجسم */}
      {bmiA?.result?.category && (
        <Link to="/profile#body" className="card row between" style={{ textDecoration: 'none', color: 'inherit' }}>
          <div>
            <div className="card-label">مؤشر كتلة الجسم</div>
            <div className="mid"><Num v={bmiA.result.value} /></div>
          </div>
          <span className={'chip' + (bmiA.result.category === 'normal' ? ' ok' : bmiA.result.category ? ' warn' : '')}>{bmiA.result.categoryLabel}</span>
        </Link>
      )}

      {/* اقتراح اليوم */}
      <section className="card stack" style={{ gap: 6 }}>
        <div className="card-label row" style={{ gap: 6, color: 'var(--accent-text)' }}><Sparkles size={16} /> اقتراح اليوم</div>
        <p>{suggestion(profile, ms, goal)}</p>
      </section>

      {bmiA && bmiA.confidence === 'not_applicable' && <Note kind="info">{bmiA.warnings[0]}</Note>}

      <Sheet open={open} title="تسجيل قياس" onClose={() => setOpen(false)}>
        <MeasurementForm onSubmit={async (m) => { await repo.addMeasurement(m); setOpen(false) }} />
      </Sheet>
    </div>
  )
}
