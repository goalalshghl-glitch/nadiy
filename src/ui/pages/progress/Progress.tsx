import { useMemo, useState } from 'react'
import { Camera, Pause, Play, Settings2, Trash2 } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { Pose, Profile } from '../../../db/db'
import * as repo from '../../../db/repo'
import * as pr from '../../../db/progress'
import { addDays, type DayStatus } from '../../../engine/commitment'
import { goalReview, isoWeekStart, movingAvg, weeklyTrend } from '../../../engine/progress'
import { ageAt, ageGroup, weightGoalProgress } from '../../../engine/body'
import { GOAL_AR } from '../../../engine/goals'
import { getExercise } from '../../../workouts/library'
import { MUSCLE_AR, type Muscle } from '../../../workouts/muscles'
import { Bars, HBars, LineChart } from '../../components/charts'
import MuscleMap from '../../components/MuscleMap'
import { Field, Note, Ring, Seg, Sheet, resizeImage } from '../../components/ui'
import { fmtDate } from '../../labels'
import { MACRO_COLORS, usePlan } from '../nutrition/hooks'

type Period = 7 | 30 | 90
const POSE_AR: Record<Pose, string> = { front: 'أمام', side: 'جانب', back: 'خلف' }
const WD_AR = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
const STATUS_AR: Record<DayStatus, string> = { trained: 'تدريب', rest: 'راحة مقررة', absent: 'غياب', paused: 'توقف', today: 'اليوم', future: '' }

export default function Progress({ profile }: { profile: Profile }) {
  const [period, setPeriod] = useState<Period>(30)
  const today = repo.today()
  const from = addDays(today, -(period - 1))
  const com = useLiveQuery(() => pr.commitmentNow(profile), [profile])
  const weights = useLiveQuery(pr.weightSeries, [], [])
  const goal = useLiveQuery(repo.activeGoal, [])
  const ms = useLiveQuery(repo.listMeasurements, [], [])
  const muscles = useLiveQuery(() => pr.muscleSets(from, today), [from, today], {})
  const thisWeek = useLiveQuery(() => pr.sessionsInRange(isoWeekStart(today), today), [today])
  const lastWeek = useLiveQuery(() => pr.sessionsInRange(addDays(isoWeekStart(today), -7), addDays(isoWeekStart(today), -1)), [today])
  const food = useLiveQuery(() => pr.nutritionDays(addDays(today, -13), today), [today], [])
  const foodThis = useLiveQuery(() => pr.nutritionDays(isoWeekStart(today), today), [today], [])
  const foodLast = useLiveQuery(() => pr.nutritionDays(addDays(isoWeekStart(today), -7), addDays(isoWeekStart(today), -1)), [today], [])
  const exIds = useLiveQuery(pr.loggedExercises, [], [])
  const [exId, setExId] = useState<string | null>(null)
  const exSel = exId ?? exIds[0] ?? null
  const exProg = useLiveQuery(async () => (exSel ? pr.exerciseProgress(exSel) : []), [exSel], [])
  const { plan } = usePlan(profile)
  const [cfgOpen, setCfgOpen] = useState(false)
  const [pauseOpen, setPauseOpen] = useState(false)

  const pw = weights.filter((p) => p.date >= from)
  const avg = movingAvg(weights).filter((p) => p.date >= from)
  const trend = weightTrendSafe(weights, today)
  const last = weights.at(-1)
  const adult = ageGroup(ageAt(profile.birthDate)) === 'adult'
  const review = goal ? goalReview(goal.type, trend, last?.v ?? null, goal.targetWeightKg, adult) : null
  const goalPct = goal?.startWeightKg && goal.targetWeightKg && last ? weightGoalProgress(goal.startWeightKg, last.v, goal.targetWeightKg) : null

  const weeks = useMemo(() => {
    if (!com) return []
    const out: { label: string; v: number; title: string }[] = []
    const w0 = isoWeekStart(today)
    for (let k = 7; k >= 0; k--) {
      const ws = addDays(w0, -7 * k), we = addDays(ws, 6)
      out.push({ label: k === 0 ? 'الحالي' : new Date(ws + 'T12:00:00').getDate() + '/' + (new Date(ws + 'T12:00:00').getMonth() + 1), v: com.result.days.filter((d) => d.status === 'trained' && d.date >= ws && d.date <= we).length, title: `أسبوع ${fmtDate(ws)}` })
    }
    return out
  }, [com, today])

  const muscleList = (Object.entries(muscles) as [Muscle, number][]).sort((a, b) => b[1] - a[1])
  const hot = muscleList.filter(([, v]) => v >= 3).map(([m]) => m)
  const warm = muscleList.filter(([, v]) => v > 0 && v < 3).map(([m]) => m)
  const avgK = (rows: { kcal: number }[]) => (rows.length ? Math.round(rows.reduce((a, r) => a + r.kcal, 0) / rows.length) : null)

  const firstM = (k: 'waistCm' | 'chestCm' | 'armCm' | 'hipCm' | 'thighCm') => { const r = ms.filter((m) => m[k] != null); return r.length >= 2 ? { a: r.at(-1)![k]!, b: r[0][k]!, from: r.at(-1)!.date } : null }
  const MEAS: [Parameters<typeof firstM>[0], string][] = [['waistCm', 'الخصر'], ['chestCm', 'الصدر'], ['armCm', 'الذراع'], ['hipCm', 'الورك'], ['thighCm', 'الفخذ']]

  return (
    <div className="page">
      <header className="row between">
        <h1 className="page-title">التقدم</h1>
      </header>

      {/* الالتزام */}
      {com && (
        <section className="card stack">
          <div className="row between">
            <div className="card-label">الالتزام بالخطة</div>
            <button className="icon-btn" aria-label="إعدادات الالتزام" onClick={() => setCfgOpen(true)}><Settings2 size={16} /></button>
          </div>
          <div className="row" style={{ gap: 16 }}>
            <Ring value={com.result.trained / com.config.targetDays} size={108} stroke={10}>
              <div className="num" style={{ fontSize: 26, lineHeight: 1 }}>{com.result.trained}</div>
              <div className="faint" style={{ fontSize: 11, fontWeight: 500 }}>من <span className="num">{com.config.targetDays}</span> يوم</div>
            </Ring>
            <div className="stack" style={{ gap: 4, flex: 1 }}>
              <div className="mid">{com.result.done ? 'أكملت الهدف' : <>باقي <span className="num">{com.result.remaining}</span> يوم تدريب</>}</div>
              <div className="faint">الالتزام: <b className="num" style={{ color: 'var(--text)' }}>{com.result.compliance == null ? '—' : Math.round(com.result.compliance * 100) + '%'}</b> من الأيام المقررة</div>
              <div className="faint">{com.result.isPaused ? 'الخطة متوقفة مؤقتًا' : com.result.expectedEnd ? <>الموعد المتوقع: {fmtDate(com.result.expectedEnd)}</> : null}</div>
              <div className="faint">منذ {fmtDate(com.config.startDate)} · <span className="num">{com.result.elapsedDays}</span> يومًا</div>
            </div>
          </div>
          <div className="stat4">
            <div><b className="num">{com.result.trained}</b><span>تدريب</span></div>
            <div><b className="num">{com.result.rest}</b><span>راحة مقررة</span></div>
            <div><b className="num">{com.result.absent}</b><span>غياب</span></div>
            <div><b className="num">{com.result.paused}</b><span>توقف</span></div>
          </div>
          <CalendarStrip days={com.result.days.slice(-35)} />
          {com.result.isPaused
            ? <button className="btn btn-primary" onClick={() => pr.resumePlan()}><Play size={16} /> استئناف الخطة</button>
            : <button className="btn btn-ghost" onClick={() => setPauseOpen(true)}><Pause size={16} /> إيقاف مؤقت (سفر، مرض…)</button>}
        </section>
      )}

      <div className="seg" role="group" aria-label="الفترة">
        {([7, 30, 90] as Period[]).map((p) => <button key={p} aria-pressed={period === p} onClick={() => setPeriod(p)}>{p === 7 ? 'أسبوع' : p === 30 ? 'شهر' : '3 أشهر'}</button>)}
      </div>

      {/* الوزن والهدف */}
      <section className="card stack">
        <div className="row between">
          <div className="card-label">الوزن</div>
          {trend != null && <span className="chip"><span className="num">{trend > 0 ? '+' : ''}{trend}</span> كجم/أسبوع</span>}
        </div>
        <LineChart label="الوزن عبر الزمن" unit="كجم" target={goal?.targetWeightKg ?? null}
          series={[{ name: 'الوزن', points: pw, color: 'var(--accent)' }, ...(pw.length >= 4 ? [{ name: 'متوسط 7 أيام', points: avg, color: '#6fb6f5', dashed: true }] : [])]} />
        {goal && <div className="row between small"><span>الهدف: {GOAL_AR[goal.type]}</span>{goalPct != null && <span>التقدم <b className="num">{Math.round(goalPct * 100)}%</b></span>}</div>}
        {trend == null && weights.length > 0 && <p className="faint">نحتاج 3 قياسات على مدى 10 أيام على الأقل لحساب معدل التقدم.</p>}
        {review && <Note kind="warn">{review}</Note>}
      </section>

      {/* مقارنة أسبوعية */}
      {thisWeek && lastWeek && (
        <section className="card stack" style={{ gap: 6 }}>
          <div className="card-label">هذا الأسبوع مقابل الماضي</div>
          <div className="cmp-row head"><span /><span>الماضي</span><span>الحالي</span><span>الفرق</span></div>
          <Compare label="جلسات" a={thisWeek.sessions} b={lastWeek.sessions} />
          <Compare label="مجموعات" a={thisWeek.sets} b={lastWeek.sets} />
          <Compare label="الحجم (كجم)" a={thisWeek.volume} b={lastWeek.volume} />
          <Compare label="دقائق تدريب" a={thisWeek.minutes} b={lastWeek.minutes} />
          <Compare label="متوسط السعرات" a={avgK(foodThis)} b={avgK(foodLast)} />
        </section>
      )}

      {/* أيام التدريب */}
      <section className="card stack">
        <div className="card-label">أيام التدريب أسبوعيًا</div>
        <Bars label="أيام التدريب لكل أسبوع" items={weeks} target={com?.config.weekdays.length ?? null} unit="يوم" />
      </section>

      {/* العضلات */}
      <section className="card stack">
        <div className="card-label">حجم التدريب لكل عضلة (مجموعات)</div>
        {muscleList.length > 0 && <div style={{ display: 'grid', placeItems: 'center' }}><MuscleMap primary={hot} secondary={warm} height={150} labels /></div>}
        <HBars items={muscleList.slice(0, 10).map(([m, v]) => ({ label: MUSCLE_AR[m], v }))} />
        {muscleList.length > 0 && <p className="faint">الأخضر الكامل: 3 مجموعات فأكثر في الفترة. المساعدة تُحسب نصف مجموعة.</p>}
      </section>

      {/* الأوزان الرياضية */}
      <section className="card stack">
        <div className="card-label">سجل الأوزان الرياضية</div>
        {exIds.length > 0 ? (
          <>
            <select className="select" value={exSel ?? ''} onChange={(e) => setExId(e.target.value)} aria-label="اختر التمرين">
              {exIds.map((id) => <option key={id} value={id}>{getExercise(id).ar}</option>)}
            </select>
            <LineChart label="أفضل وزن لكل جلسة" unit="كجم" series={[{ name: 'أفضل وزن', points: exProg, color: 'var(--accent)' }]} />
            {exProg.length > 0 && <p className="faint">أفضل مجموعة آخر جلسة: <span className="num">{exProg.at(-1)!.v}</span> كجم × <span className="num">{exProg.at(-1)!.reps}</span></p>}
          </>
        ) : <div className="chart-empty">أنهِ جلسة بأوزان لتظهر هنا</div>}
      </section>

      {/* التغذية */}
      <section className="card stack">
        <div className="card-label">السعرات اليومية (آخر 14 يومًا)</div>
        <Bars label="السعرات اليومية" unit="سعرة" target={plan?.status === 'ok' ? plan.kcal : null} items={food.map((d) => ({ label: String(new Date(d.date + 'T12:00:00').getDate()), v: d.kcal, title: fmtDate(d.date) }))} />
        <div className="card-label">البروتين اليومي (جم)</div>
        <Bars label="البروتين اليومي" unit="جم" color={MACRO_COLORS.p} target={plan?.status === 'ok' ? plan.proteinG : null} items={food.map((d) => ({ label: String(new Date(d.date + 'T12:00:00').getDate()), v: d.p, title: fmtDate(d.date) }))} />
      </section>

      {/* القياسات */}
      <section className="card stack" style={{ gap: 6 }}>
        <div className="card-label">تغيّر القياسات</div>
        <div className="cmp-row head"><span /><span>الأول</span><span>الأخير</span><span>الفرق</span></div>
        {MEAS.map(([k, l]) => { const x = firstM(k); return x ? <Compare key={k} label={l} a={x.b} b={x.a} unit="سم" lowerIsBetter={k === 'waistCm'} /> : null })}
        {MEAS.every(([k]) => !firstM(k)) && <p className="faint">سجّل قياسين على الأقل لأي جزء من صفحة «ملفي».</p>}
      </section>

      <Photos />

      <Sheet open={pauseOpen} title="إيقاف الخطة مؤقتًا" onClose={() => setPauseOpen(false)}>
        <PauseForm onDone={() => setPauseOpen(false)} />
      </Sheet>
      <Sheet open={cfgOpen} title="إعدادات الالتزام" onClose={() => setCfgOpen(false)}>
        {com && <CommitmentForm profile={profile} cfg={com.config} onDone={() => setCfgOpen(false)} />}
      </Sheet>
    </div>
  )
}

function weightTrendSafe(w: { date: string; v: number }[], today: string) {
  return w.length ? weeklyTrend(w, 28, today) : null
}

function Compare(p: { label: string; a: number | null; b: number | null; unit?: string; lowerIsBetter?: boolean }) {
  const d = p.a != null && p.b != null ? Math.round((p.a - p.b) * 10) / 10 : null
  const good = d == null || d === 0 ? null : p.lowerIsBetter ? d < 0 : d > 0
  return (
    <div className="cmp-row">
      <span>{p.label}</span>
      <span className="num faint">{p.b ?? '—'}</span>
      <span className="num">{p.a ?? '—'}</span>
      <span className={'num cmp-d' + (good == null ? '' : good ? ' up' : ' down')}>{d == null ? '' : (d > 0 ? '+' : '') + d}{p.unit && d != null ? ' ' + p.unit : ''}</span>
    </div>
  )
}

function CalendarStrip({ days }: { days: { date: string; status: DayStatus }[] }) {
  return (
    <div className="stack" style={{ gap: 6 }}>
      <div className="cal">{days.map((d) => <i key={d.date} role="img" className={'s-' + d.status} title={`${fmtDate(d.date)}: ${STATUS_AR[d.status]}`} aria-label={`${fmtDate(d.date)}: ${STATUS_AR[d.status]}`} />)}</div>
      <div className="legend">{(['trained', 'rest', 'absent', 'paused'] as DayStatus[]).map((s) => <span key={s}><i className={'s-' + s} />{STATUS_AR[s]}</span>)}</div>
    </div>
  )
}

function PauseForm({ onDone }: { onDone: () => void }) {
  const [reason, setReason] = useState('')
  return (
    <div className="stack">
      <p className="muted">أيام التوقف تُسجَّل منفصلة: لا تُحسب غيابًا ولا تُحذف أيام تدريبك المنجزة. عند الاستئناف يكمل العد من حيث توقفت.</p>
      <Field label="السبب (اختياري)"><input className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="سفر، مرض، امتحانات…" /></Field>
      <button className="btn btn-primary" onClick={async () => { await pr.pausePlan(reason); onDone() }}><Pause size={16} /> إيقاف من اليوم</button>
    </div>
  )
}

function CommitmentForm({ profile, cfg, onDone }: { profile: Profile; cfg: { targetDays: number; weekdays: number[]; history: { at: string; change: string }[] }; onDone: () => void }) {
  const [target, setTarget] = useState(String(cfg.targetDays))
  const [wd, setWd] = useState<number[]>(cfg.weekdays)
  const [err, setErr] = useState<string | null>(null)
  const [confirm, setConfirm] = useState(false)
  const changes: string[] = []
  if (Number(target) !== cfg.targetDays) changes.push(`الهدف ${cfg.targetDays} ← ${target} يوم`)
  if (wd.slice().sort().join() !== cfg.weekdays.slice().sort().join()) changes.push(`أيام التدريب: ${wd.slice().sort().map((d) => WD_AR[d]).join('، ')}`)
  return (
    <div className="stack">
      <Field label="عدد أيام التدريب الفعلية المطلوبة"><input className="input" inputMode="numeric" value={target} onChange={(e) => setTarget(e.target.value)} aria-label="هدف أيام التدريب" /></Field>
      <div className="field"><span>أيام التدريب المقررة (الباقي راحة مقررة)</span>
        <div className="seg">{WD_AR.map((d, i) => <button key={i} type="button" aria-pressed={wd.includes(i)} onClick={() => setWd(wd.includes(i) ? wd.filter((x) => x !== i) : [...wd, i])}>{d}</button>)}</div>
      </div>
      {err && <Note kind="danger">{err}</Note>}
      {!confirm ? (
        <button className="btn btn-primary" disabled={!changes.length} onClick={() => setConfirm(true)}>مراجعة التعديل</button>
      ) : (
        <>
          <Note kind="warn">سيُطبَّق: {changes.join(' · ')}. أيامك المنجزة لا تتغير، ويُحفظ التعديل في السجل.</Note>
          <button className="btn btn-primary" onClick={async () => { try { await pr.updateCommitment(profile, { targetDays: Number(target), weekdays: wd }, changes.join(' · ')); onDone() } catch (e) { setErr((e as Error).message); setConfirm(false) } }}>أوافق، طبّق التعديل</button>
        </>
      )}
      {cfg.history.length > 0 && <details className="explain"><summary>سجل التعديلات</summary>{cfg.history.slice().reverse().map((h) => <div key={h.at} className="faint">{fmtDate(h.at.slice(0, 10))}: {h.change}</div>)}</details>}
    </div>
  )
}

function Photos() {
  const photos = useLiveQuery(pr.listPhotos, [], [])
  const [pose, setPose] = useState<Pose>('front')
  const [err, setErr] = useState<string | null>(null)
  const [view, setView] = useState<string | null>(null)
  const mine = photos.filter((p) => p.pose === pose)
  const first = mine[0], last = mine.at(-1)
  return (
    <section className="card stack">
      <div className="card-label">صور التقدم</div>
      <Seg value={pose} onChange={setPose} options={(['front', 'side', 'back'] as Pose[]).map((p) => ({ value: p, label: POSE_AR[p] }))} />
      {first && last && first.id !== last.id ? (
        <div className="ba">
          <figure><img src={first.dataUrl} alt={`قبل — ${fmtDate(first.date)}`} /><figcaption>قبل · {fmtDate(first.date)}</figcaption></figure>
          <figure><img src={last.dataUrl} alt={`بعد — ${fmtDate(last.date)}`} /><figcaption>بعد · {fmtDate(last.date)}</figcaption></figure>
        </div>
      ) : <p className="faint">{mine.length ? 'أضف صورة ثانية بنفس الوضعية لتظهر المقارنة.' : 'لا توجد صور بهذه الوضعية.'}</p>}
      {mine.length > 0 && (
        <div className="thumbs">{mine.map((p) => <button key={p.id} onClick={() => setView(p.id)} aria-label={`صورة ${fmtDate(p.date)}`}><img src={p.dataUrl} alt="" /></button>)}</div>
      )}
      <label className="btn btn-ghost" style={{ cursor: 'pointer' }}>
        <Camera size={16} /> إضافة صورة ({POSE_AR[pose]})
        <input type="file" accept="image/*" hidden onChange={async (e) => {
          const f = e.target.files?.[0]; e.target.value = ''
          if (!f) return
          try { setErr(null); await pr.addPhoto(repo.today(), pose, await resizeImage(f, 900)) } catch (x) { setErr((x as Error).message) }
        }} />
      </label>
      {err && <Note kind="danger">{err}</Note>}
      <p className="faint">الصور تُحفظ على جهازك فقط. للمقارنة البصرية فقط — لا يُقدَّر منها نسبة دهون أو أي تشخيص. التقط الصور بنفس الإضاءة والمسافة.</p>
      <Sheet open={!!view} title="صورة التقدم" onClose={() => setView(null)}>
        {view && (() => { const p = photos.find((x) => x.id === view); return p ? (
          <div className="stack">
            <img src={p.dataUrl} alt="" style={{ width: '100%', borderRadius: 16 }} />
            <div className="faint">{fmtDate(p.date)} · {POSE_AR[p.pose]}</div>
            <button className="btn btn-danger" onClick={async () => { await pr.deletePhoto(p.id); setView(null) }}><Trash2 size={16} /> حذف الصورة</button>
          </div>) : null })()}
      </Sheet>
    </section>
  )
}
