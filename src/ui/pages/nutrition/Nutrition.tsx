import { Fragment, useMemo, useState } from 'react'
import { Apple, ScanBarcode, ChevronLeft, ChevronRight, Coffee, Copy, Droplet, Info, Lightbulb, Moon, Plus, Save, Search, Star, Sun, Trash2 } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { FoodLog, MealKey, Profile } from '../../../db/db'
import * as repo from '../../../db/repo'
import * as nu from '../../../db/nutrition'
import { macrosFor, needsReview, type NutritionPlan } from '../../../engine/nutrition'
import { getReference } from '../../../references/references'
import { CAT_AR, type Food } from '../../../nutrition/types'
import { Field, Note, Ring, Sheet } from '../../components/ui'
import BarcodePanel from './BarcodePanel'
import { MACRO_COLORS, usePlan } from './hooks'
import { fmtDate } from '../../labels'

export const MEALS: { key: MealKey; ar: string; Icon: typeof Sun }[] = [
  { key: 'breakfast', ar: 'الفطور', Icon: Coffee }, { key: 'lunch', ar: 'الغداء', Icon: Sun }, { key: 'dinner', ar: 'العشاء', Icon: Moon }, { key: 'snack', ar: 'وجبات خفيفة', Icon: Apple },
]
const mealNow = (h = new Date().getHours()): MealKey => (h < 11 ? 'breakfast' : h < 16 ? 'lunch' : h < 21 ? 'dinner' : 'snack')
const DAY_AR = ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت']

/** نصيحة واحدة لليوم مبنية على السجل والخطة فقط */
export function nutritionTip(plan: NutritionPlan | undefined, t: { kcal: number; p: number }, count: number): string | null {
  if (!plan || plan.status !== 'ok') return null
  if (count === 0) return 'ابدأ بتسجيل أول وجبة اليوم؛ التسجيل وقت الأكل أدق من التذكّر لاحقًا.'
  const leftP = plan.proteinG! - t.p
  if (t.kcal > plan.kcal! * 1.1) return `تجاوزت هدف السعرات بـ ${t.kcal - plan.kcal!} سعرة. لا مشكلة في يوم واحد؛ المهم متوسط الأسبوع.`
  if (leftP >= 20) return `باقي لك ${leftP} جم بروتين. مثال: 150 جم صدر دجاج = 46 جم، أو علبة زبادي يوناني = 17 جم.`
  if (t.kcal >= plan.kcal! * 0.9) return 'أنت ضمن هدفك لليوم.'
  return `باقي ${plan.kcal! - t.kcal} سعرة لهدف اليوم.`
}

const shift = (d: string, n: number) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return repo.today(x) }

export default function Nutrition({ profile }: { profile: Profile }) {
  const [date, setDate] = useState(repo.today())
  const { plan, snapshotAt, weightKg } = usePlan(profile)
  const logs = useLiveQuery(() => nu.dayLogs(date), [date], [] as FoodLog[])
  const water = useLiveQuery(() => nu.waterFor(date), [date], 0)
  const trackWater = useLiveQuery(() => repo.getSetting<boolean>('trackWater', false), [], false)
  const [add, setAdd] = useState<MealKey | null>(null)
  const [edit, setEdit] = useState<FoodLog | null>(null)
  const [save, setSave] = useState<MealKey | null>(null)
  const [how, setHow] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const t = nu.totals(logs)
  const isToday = date === repo.today()
  const tip = nutritionTip(plan, t, logs.length)
  const review = plan && snapshotAt && weightKg != null ? needsReview(weightKg, snapshotAt, null) : null

  return (
    <div className="page">
      <header className="stack" style={{ gap: 4 }}>
        <h1 className="page-title">التغذية</h1>
        <div className="row between">
          <button className="icon-btn" aria-label="اليوم السابق" onClick={() => setDate(shift(date, -1))}><ChevronRight size={18} /></button>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontWeight: 700 }}>{isToday ? 'اليوم' : fmtDate(date)}</div>
            {isToday && <div className="faint">{fmtDate(date)}</div>}
          </div>
          <button className="icon-btn" aria-label="اليوم التالي" disabled={isToday} style={{ opacity: isToday ? 0.3 : 1 }} onClick={() => setDate(shift(date, 1))}><ChevronLeft size={18} /></button>
        </div>
        <WeekStrip date={date} onPick={setDate} />
      </header>

      <section className="card stack">
        <div className="row between">
          <div className="card-label">مجموع اليوم</div>
          <button className="link-btn row" style={{ gap: 4 }} onClick={() => setHow(true)}><Info size={14} /> كيف حُسبت خطتي؟</button>
        </div>
        {plan?.status === 'ok' ? (
          <div className="macro-rings">
            <MacroRing label="السعرات" unit="" v={t.kcal} target={plan.kcal!} color={MACRO_COLORS.kcal} />
            <MacroRing label="البروتين" unit="جم" v={t.p} target={plan.proteinG!} color={MACRO_COLORS.p} />
            <MacroRing label="الكربوهيدرات" unit="جم" v={t.c} target={plan.carbG!} color={MACRO_COLORS.c} />
            <MacroRing label="الدهون" unit="جم" v={t.f} target={plan.fatG!} color={MACRO_COLORS.f} />
          </div>
        ) : plan ? (
          <Note kind="warn">{plan.status === 'needs_data' ? <>لحساب احتياجك: {plan.missing.join('، ')}.</> : plan.warnings[0]}</Note>
        ) : null}
        {plan?.status === 'ok' && <div className="faint" style={{ textAlign: 'center' }}><span className="num">{t.kcal}</span> من <span className="num">{plan.kcal}</span> سعرة · المتبقي <span className="num">{Math.max(0, plan.kcal! - t.kcal)}</span></div>}
      </section>

      <div className="row" style={{ gap: 8 }}>
        <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => setAdd(mealNow())}><Search size={18} /> ابحث وأضف طعامًا</button>
      </div>
      {tip && isToday && <div className="tip"><Lightbulb size={18} /><div><b>نصيحة اليوم</b><p>{tip}</p></div></div>}

      {plan?.warnings.slice(0, 1).map((w) => <Note key={w} kind="info">{w}</Note>)}
      {review && <Note kind="warn">{review}</Note>}
      {msg && <div onClick={() => setMsg(null)}><Note kind="info">{msg}</Note></div>}

      {MEALS.map((m) => {
        const rows = logs.filter((x) => x.meal === m.key)
        const mt = nu.totals(rows)
        return (
          <section key={m.key} className="card stack" style={{ gap: 8 }}>
            <div className="row between">
              <div className="row" style={{ gap: 10 }}>
                <span className="meal-ico"><m.Icon size={18} /></span>
                <div>
                <div style={{ fontWeight: 700 }}>{m.ar}</div>
                <div className="faint"><span className="num">{mt.kcal}</span> سعرة · <span className="num">{mt.p}</span> جم بروتين</div>
                </div>
              </div>
              <div className="row" style={{ gap: 6 }}>
                {rows.length > 0 && <button className="icon-btn" aria-label={`حفظ ${m.ar} كوجبة`} onClick={() => setSave(m.key)}><Save size={16} /></button>}
                {rows.length === 0 && <button className="icon-btn" aria-label={`تكرار ${m.ar} السابق`} onClick={async () => { const n = await nu.copyLastMeal(date, m.key); if (!n) setMsg('لا توجد وجبة سابقة لتكرارها') }}><Copy size={16} /></button>}
                <button className="icon-btn" style={{ background: 'var(--accent)', color: 'var(--accent-ink)' }} aria-label={`إضافة إلى ${m.ar}`} onClick={() => setAdd(m.key)}><Plus size={18} /></button>
              </div>
            </div>
            {rows.map((x) => (
              <button key={x.id} className="food-row" onClick={() => setEdit(x)}>
                <div className="grow">
                  <div>{x.name}{x.estimated && <span className="chip" style={{ marginInlineStart: 6 }}>تقديري</span>}</div>
                  <div className="faint"><span className="num">{x.grams}</span> جم</div>
                </div>
                <div className="macros-mini num">
                  <b>{x.kcal}</b>
                  <span style={{ color: MACRO_COLORS.p }}>{Math.round(x.p)}P</span>
                  <span style={{ color: MACRO_COLORS.c }}>{Math.round(x.c)}C</span>
                  <span style={{ color: MACRO_COLORS.f }}>{Math.round(x.f)}F</span>
                </div>
              </button>
            ))}
          </section>
        )
      })}

      {trackWater ? (
        <section className="card row between">
          <div className="row" style={{ gap: 8 }}><Droplet size={18} style={{ color: MACRO_COLORS.p }} /><div><div style={{ fontWeight: 700 }}>الماء</div><div className="faint"><span className="num">{(water / 1000).toFixed(2)}</span> لتر</div></div></div>
          <div className="row" style={{ gap: 6 }}>
            <button className="btn btn-ghost btn-sm" onClick={() => nu.addWater(date, -250)} disabled={water <= 0}>−</button>
            <button className="btn btn-primary btn-sm" onClick={() => nu.addWater(date, 250)}>+ كوب 250 مل</button>
          </div>
        </section>
      ) : (
        <button className="btn btn-ghost" onClick={() => repo.setSetting('trackWater', true)}><Droplet size={16} /> تفعيل متابعة الماء</button>
      )}

      <p className="faint">قيم الأطعمة من USDA FoodData Central لكل 100 جم؛ الطبخ والإضافات تغيّرها. «تقديري» = قيمة من الملصق أو أدخلتها أنت. التسجيل بالصورة غير متاح لأنه لا يحسب الكمية بدقة.</p>

      <Sheet open={!!add} title={`إضافة إلى ${MEALS.find((m) => m.key === add)?.ar ?? ''}`} onClose={() => setAdd(null)}>
        {add && <AddFood date={date} meal={add} onDone={() => setAdd(null)} />}
      </Sheet>
      <Sheet open={!!edit} title={edit?.name ?? ''} onClose={() => setEdit(null)}>
        {edit && <EditLog row={edit} onDone={() => setEdit(null)} />}
      </Sheet>
      <Sheet open={!!save} title="حفظ كوجبة" onClose={() => setSave(null)}>
        {save && <SaveMeal date={date} meal={save} onDone={() => setSave(null)} />}
      </Sheet>
      <Sheet open={how} title="كيف حُسبت خطتك؟" onClose={() => setHow(false)}>
        {plan && <PlanExplain plan={plan} />}
      </Sheet>
    </div>
  )
}

function WeekStrip({ date, onPick }: { date: string; onPick: (d: string) => void }) {
  const today = repo.today()
  const end = date > shift(today, -4) ? today : shift(date, 3)
  const days = Array.from({ length: 7 }, (_, i) => shift(end, i - 6))
  const logged = useLiveQuery(async () => new Set((await Promise.all(days.map(async (d) => ((await nu.dayLogs(d)).length ? d : null)))).filter(Boolean) as string[]), [end], new Set<string>())
  return (
    <div className="week-strip" role="group" aria-label="اختيار اليوم">
      {days.map((d) => {
        const x = new Date(d + 'T12:00:00')
        return (
          <button key={d} aria-pressed={d === date} onClick={() => onPick(d)} aria-label={fmtDate(d)}>
            <span>{DAY_AR[x.getDay()]}</span>
            <b className="num">{x.getDate()}</b>
            <i className={logged.has(d) ? 'on' : ''} />
          </button>
        )
      })}
    </div>
  )
}

function MacroRing(p: { label: string; unit: string; v: number; target: number; color: string }) {
  const over = p.v > p.target * 1.05
  return (
    <div className="stack" style={{ alignItems: 'center', gap: 4 }}>
      <Ring value={p.target ? p.v / p.target : 0} size={74} stroke={7} color={p.color}>
        <div className="num" style={{ fontSize: 17, lineHeight: 1 }}>{p.v}</div>
        {p.unit && <div className="faint" style={{ fontSize: 10, fontWeight: 500 }}>{p.unit}</div>}
      </Ring>
      <div className="small" style={{ fontWeight: 600 }}>{p.label}</div>
      <div className="faint" style={{ fontSize: 11, color: over ? 'var(--warn)' : undefined }}>من <span className="num">{p.target}</span></div>
    </div>
  )
}

function AddFood(props: { date: string; meal: MealKey; onDone: () => void }) {
  const foods = useLiveQuery(nu.allFoods, [], [] as Food[])
  const favs = useLiveQuery(nu.favoriteIds, [], new Set<string>())
  const recent = useLiveQuery(() => nu.recentFoodIds(), [], [] as string[])
  const meals = useLiveQuery(nu.savedMeals, [], [])
  const [q, setQ] = useState('')
  const [tab, setTab] = useState<'all' | 'fav' | 'recent' | 'meals'>('all')
  const [pick, setPick] = useState<Food | null>(null)
  const [custom, setCustom] = useState(false)
  const [barcode, setBarcode] = useState(false)
  const byId = useMemo(() => new Map(foods.map((f) => [f.id, f])), [foods])
  const base = tab === 'fav' ? foods.filter((f) => favs.has(f.id)) : tab === 'recent' ? recent.map((id) => byId.get(id)).filter((f): f is Food => !!f) : foods
  const list = nu.searchFoods(base, q).slice(0, 60)

  if (pick) return <Portion food={pick} fav={favs.has(pick.id)} onBack={() => setPick(null)} onAdd={async (g) => { await nu.logFood(props.date, props.meal, pick.id, g); props.onDone() }} />
  if (barcode) return <BarcodePanel onBack={() => setBarcode(false)} onFound={async (id) => { setBarcode(false); setPick((await nu.getFood(id)) ?? null) }} />
  if (custom) return <CustomFoodForm onBack={() => setCustom(false)} onSaved={async (id) => { setCustom(false); setPick((await nu.getFood(id)) ?? null) }} />

  return (
    <div className="stack" style={{ gap: 10 }}>
      <div className="row" style={{ gap: 8 }}>
        <input className="input" autoFocus placeholder="ابحث: دجاج، أرز، تمر…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="بحث عن طعام" />
        <button className="icon-btn" style={{ width: 50, height: 50, flex: 'none' }} aria-label="الباركود" onClick={() => setBarcode(true)}><ScanBarcode size={20} /></button>
      </div>
      <div className="chips-scroll">
        {([['all', 'الكل'], ['fav', 'المفضلة'], ['recent', 'الأخيرة'], ['meals', 'وجباتي']] as const).map(([k, l]) => <button key={k} className="pill" aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      {tab === 'meals' ? (
        <div className="list">
          {meals.length === 0 && <p className="muted">لا توجد وجبات محفوظة. سجّل وجبة ثم اضغط زر الحفظ بجانبها.</p>}
          {meals.map((m) => (
            <div key={m.id} className="list-item">
              <div className="grow"><div style={{ fontWeight: 600 }}>{m.name}</div><div className="faint"><span className="num">{m.items.length}</span> أصناف</div></div>
              <button className="icon-btn" aria-label="حذف الوجبة المحفوظة" onClick={() => nu.deleteSavedMeal(m.id)}><Trash2 size={14} /></button>
              <button className="btn btn-primary btn-sm" onClick={async () => { await nu.logSavedMeal(m.id, props.date, props.meal); props.onDone() }}>إضافة</button>
            </div>
          ))}
        </div>
      ) : (
        <div className="list">
          {list.map((f) => (
            <button key={f.id} className="list-item" style={{ width: '100%', textAlign: 'start' }} onClick={() => setPick(f)}>
              <div className="grow">
                <div style={{ fontWeight: 600 }}>{favs.has(f.id) && <Star size={12} fill="currentColor" style={{ color: 'var(--accent-text)', marginInlineEnd: 4 }} />}{f.ar}</div>
                <div className="faint">{CAT_AR[f.cat]} · <span className="num">{f.kcal}</span> سعرة / 100 جم{f.source === 'user' && ' · تقديري'}</div>
              </div>
              <ChevronLeft size={16} className="faint" />
            </button>
          ))}
          {list.length === 0 && <p className="muted" style={{ padding: '12px 0' }}>لا نتائج. أضف الطعام بقيمه من الملصق.</p>}
        </div>
      )}
      <button className="btn btn-ghost" onClick={() => setCustom(true)}><Plus size={16} /> طعام غير موجود؟ أضفه من الملصق</button>
    </div>
  )
}

function Portion(props: { food: Food; fav: boolean; onBack: () => void; onAdd: (g: number) => Promise<void> }) {
  const f = props.food
  const [g, setG] = useState(String(f.portions[0]?.g ?? 100))
  const [err, setErr] = useState<string | null>(null)
  const grams = parseFloat(g)
  const m = macrosFor(f, Number.isFinite(grams) ? grams : 0)
  return (
    <div className="stack">
      <div className="row between">
        <div><div className="mid">{f.ar}</div>{f.en && <div className="faint" dir="ltr" style={{ textAlign: 'right' }}>{f.en}</div>}</div>
        <button className="icon-btn" aria-label={props.fav ? 'إزالة من المفضلة' : 'إضافة للمفضلة'} onClick={() => nu.toggleFavorite(f.id)} style={props.fav ? { color: 'var(--accent-text)' } : {}}><Star size={18} fill={props.fav ? 'currentColor' : 'none'} /></button>
      </div>
      <Field label="الكمية (جرام)" error={err}>
        <input className="input" inputMode="decimal" value={g} onChange={(e) => setG(e.target.value)} aria-label="الكمية بالجرام" />
      </Field>
      <div className="seg">
        {f.portions.map((p) => <button key={p.label} type="button" onClick={() => setG(String(p.g))}>{p.label} ({p.g} جم)</button>)}
        {[50, 100, 150, 200].map((x) => <button key={x} type="button" onClick={() => setG(String(x))}>{x} جم</button>)}
      </div>
      <div className="stat4">
        <div><b className="num">{m.kcal}</b><span>سعرة</span></div>
        <div><b className="num" style={{ color: MACRO_COLORS.p }}>{m.p}</b><span>بروتين</span></div>
        <div><b className="num" style={{ color: MACRO_COLORS.c }}>{m.c}</b><span>كربوهيدرات</span></div>
        <div><b className="num" style={{ color: MACRO_COLORS.f }}>{m.f}</b><span>دهون</span></div>
      </div>
      {f.portions.length > 0 && <p className="faint">أوزان الحصص تقريبية؛ الأدق وزن الطعام بالجرام.</p>}
      {f.source === 'user' && <Note kind="info">قيمة تقديرية أدخلتها أنت.</Note>}
      <button className="btn btn-primary" onClick={async () => { const e = nu.validateGrams(grams); if (e) return setErr(e); await props.onAdd(grams) }}>إضافة</button>
      <button className="btn btn-ghost" onClick={props.onBack}>رجوع</button>
    </div>
  )
}

function CustomFoodForm(props: { onBack: () => void; onSaved: (id: string) => void }) {
  const [v, setV] = useState({ ar: '', kcal: '', p: '', c: '', f: '', portion: '' })
  const [err, setErr] = useState<string | null>(null)
  const n = (s: string) => (s.trim() === '' ? null : Number(s))
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value })
  return (
    <div className="stack">
      <p className="muted small">انسخ القيم من الملصق الغذائي <b>لكل 100 جم</b>. ستظهر كقيمة تقديرية.</p>
      <Field label="الاسم"><input className="input" value={v.ar} onChange={set('ar')} /></Field>
      <div className="grid2">
        <Field label="السعرات / 100 جم"><input className="input" inputMode="decimal" value={v.kcal} onChange={set('kcal')} /></Field>
        <Field label="البروتين (جم)"><input className="input" inputMode="decimal" value={v.p} onChange={set('p')} /></Field>
        <Field label="الكربوهيدرات (جم)"><input className="input" inputMode="decimal" value={v.c} onChange={set('c')} /></Field>
        <Field label="الدهون (جم)"><input className="input" inputMode="decimal" value={v.f} onChange={set('f')} /></Field>
      </div>
      <Field label="وزن الحصة (اختياري، جم)"><input className="input" inputMode="decimal" value={v.portion} onChange={set('portion')} /></Field>
      {err && <Note kind="danger">{err}</Note>}
      <button className="btn btn-primary" onClick={async () => {
        const f = { ar: v.ar, kcal: n(v.kcal), p: n(v.p), c: n(v.c), f: n(v.f) }
        const e = nu.validateFood(f); if (e) return setErr(e)
        props.onSaved(await nu.addCustomFood({ ...(f as { ar: string; kcal: number; p: number; c: number; f: number }), portionG: n(v.portion) }))
      }}>حفظ الطعام</button>
      <button className="btn btn-ghost" onClick={props.onBack}>رجوع</button>
    </div>
  )
}

function EditLog(props: { row: FoodLog; onDone: () => void }) {
  const [g, setG] = useState(String(props.row.grams))
  const [err, setErr] = useState<string | null>(null)
  return (
    <div className="stack">
      <Field label="الكمية (جرام)" error={err}><input className="input" inputMode="decimal" value={g} onChange={(e) => setG(e.target.value)} aria-label="تعديل الكمية" /></Field>
      <button className="btn btn-primary" onClick={async () => { try { await nu.updateLogGrams(props.row.id, parseFloat(g)); props.onDone() } catch (e) { setErr((e as Error).message) } }}>حفظ</button>
      <button className="btn btn-danger" onClick={async () => { await nu.deleteLog(props.row.id); props.onDone() }}><Trash2 size={16} /> حذف من اليوم</button>
    </div>
  )
}

function SaveMeal(props: { date: string; meal: MealKey; onDone: () => void }) {
  const [name, setName] = useState('')
  const [err, setErr] = useState<string | null>(null)
  return (
    <div className="stack">
      <Field label="اسم الوجبة" error={err}><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="مثال: فطوري المعتاد" /></Field>
      <button className="btn btn-primary" onClick={async () => { try { await nu.saveMeal(name, props.date, props.meal); props.onDone() } catch (e) { setErr((e as Error).message) } }}>حفظ</button>
    </div>
  )
}

export function PlanExplain({ plan }: { plan: NutritionPlan }) {
  if (plan.status !== 'ok') return <Note kind="warn">{plan.missing.join('، ') || plan.warnings[0]}</Note>
  return (
    <div className="stack" style={{ gap: 10 }}>
      <div className="stat4">
        <div><b className="num">{plan.kcal}</b><span>سعرة</span></div>
        <div><b className="num">{plan.proteinG}</b><span>بروتين</span></div>
        <div><b className="num">{plan.carbG}</b><span>كربوهيدرات</span></div>
        <div><b className="num">{plan.fatG}</b><span>دهون</span></div>
      </div>
      {plan.expectedWeeklyChangeKg && plan.expectedWeeklyChangeKg[0] !== 0 && (
        <Note kind="info">التغيّر المتوقع تقريبًا: <span className="num">{plan.expectedWeeklyChangeKg.map(Math.abs).join('–')}</span> كجم أسبوعيًا {plan.expectedWeeklyChangeKg[0] < 0 ? 'نزولًا' : 'صعودًا'}. توقع وليس ضمانًا؛ يختلف من شخص لآخر.</Note>
      )}
      <div className="card-label">خطوات الحساب</div>
      {plan.steps.map((s) => (
        <div key={s.label} className="list-item" style={{ alignItems: 'flex-start' }}>
          <div className="grow"><div style={{ fontWeight: 600 }}>{s.label}</div><div className="faint">{s.rule}</div><div className="faint" style={{ fontSize: 11 }}>المرجع: {getReference(s.refId).authority}</div></div>
          <b className="num" style={{ whiteSpace: 'nowrap' }}>{s.value}</b>
        </div>
      ))}
      <div className="card-label">المدخلات</div>
      <dl className="kv">{Object.entries(plan.inputs).map(([k, v]) => <Fragment key={k}><dt>{k}</dt><dd>{v ?? '—'}</dd></Fragment>)}</dl>
      <div className="card-label">الثقة: {plan.confidence === 'moderate' ? 'متوسطة (تقدير)' : 'منخفضة'}</div>
      {[...plan.warnings, ...plan.limitations].map((w) => <Note key={w} kind="info">{w}</Note>)}
      <div className="card-label">المراجع</div>
      <ul className="small" style={{ paddingInlineStart: 16 }}>{plan.refIds.map((id) => { const r = getReference(id); return <li key={id}><a href={r.url} target="_blank" rel="noreferrer">{r.authority}</a></li> })}</ul>
      <p className="faint">حُسبت في {new Date(plan.computedAt).toLocaleString('ar-SA-u-ca-gregory-nu-latn')}. تُعاد تلقائيًا عند تغيّر وزنك أو بياناتك أو هدفك. هذه ليست خطة علاجية؛ عند وجود حالة صحية راجع مختصًا.</p>
    </div>
  )
}
