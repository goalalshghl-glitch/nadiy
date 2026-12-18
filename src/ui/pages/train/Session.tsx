import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Check, ChevronLeft, ChevronRight, Info, ListOrdered, Minus, Plus, Repeat, SkipForward, StickyNote, Trash2, Undo2 } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { Profile, Session, WorkSet } from '../../../db/db'
import * as tr from '../../../db/training'
import { ACTION_AR, suggest, type Effort } from '../../../engine/progression'
import { alternativesFor, getExercise } from '../../../workouts/library'
import { availableEquipment } from '../../../workouts/muscles'
import MuscleMap from '../../components/MuscleMap'
import { Note, Seg, Sheet } from '../../components/ui'
import { ExCard, fmtRest, fmtTarget, usePlanInput } from './common'

function useNow(ms = 1000) {
  const [n, setN] = useState(() => Date.now())
  useEffect(() => { const t = setInterval(() => setN(Date.now()), ms); return () => clearInterval(t) }, [ms])
  return n
}
let justFinished: string | null = null
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export default function SessionPage({ profile }: { profile: Profile }) {
  const session = useLiveQuery(tr.activeSession, [], null)
  const sets = useLiveQuery(async () => (session ? tr.setsFor(session.id) : []), [session?.id, session?.updatedAt], [] as WorkSet[])
  const [idx, setIdx] = useState<number | null>(null)
  const [finishOpen, setFinishOpen] = useState(false)
  const [listOpen, setListOpen] = useState(false)
  const now = useNow()

  useEffect(() => {
    if (session && idx == null) { const i = session.items.findIndex((x) => x.status === 'todo'); setIdx(i < 0 ? 0 : i) }
  }, [session, idx])

  if (session === null) return null
  if (!session) return <Navigate to={justFinished ? `/train/s/${justFinished}` : '/train'} replace />
  if (justFinished && justFinished !== session.id) justFinished = null
  const i = Math.min(idx ?? 0, session.items.length - 1)
  const elapsed = (now - new Date(session.startedAt).getTime()) / 1000

  return (
    <div className="page" style={{ gap: 12 }}>
      <div className="sess-top stack" style={{ gap: 8 }}>
        <div className="row between">
          <div>
            <div style={{ fontWeight: 700 }}>{session.dayName}</div>
            <div className="faint num">{mmss(elapsed)}</div>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <button className="icon-btn" aria-label="قائمة التمارين" onClick={() => setListOpen(true)}><ListOrdered size={18} /></button>
            <button className="btn btn-primary btn-sm" onClick={() => setFinishOpen(true)}><Check size={16} /> إنهاء</button>
          </div>
        </div>
        <div className="ex-tabs" aria-hidden>
          {session.items.map((it, k) => <i key={k} className={(it.status === 'done' ? 'done' : it.status === 'skipped' ? 'skip' : '') + (k === i ? ' cur' : '')} />)}
        </div>
      </div>

      <ExercisePanel key={i + session.items[i].exerciseId} session={session} index={i} sets={sets} profile={profile}
        onAdvance={() => { const n = session.items.findIndex((x, k) => k > i && x.status === 'todo'); const f = n >= 0 ? n : session.items.findIndex((x) => x.status === 'todo'); if (f >= 0) setIdx(f) }} />

      <div className="row between">
        <button className="btn btn-ghost btn-sm" disabled={i === 0} onClick={() => setIdx(i - 1)}><ChevronRight size={16} /> السابق</button>
        <span className="faint"><span className="num">{i + 1}/{session.items.length}</span></span>
        <button className="btn btn-ghost btn-sm" disabled={i === session.items.length - 1} onClick={() => setIdx(i + 1)}>التالي <ChevronLeft size={16} /></button>
      </div>

      <div style={{ height: session.restEndsAt ? 96 : 0 }} aria-hidden />
      <RestTimer session={session} now={now} />

      <Sheet open={listOpen} title="تمارين الجلسة" onClose={() => setListOpen(false)}>
        <div className="stack" style={{ gap: 8 }}>
          {session.items.map((it, k) => {
            const e = getExercise(it.exerciseId)
            const n = sets.filter((s) => s.exerciseId === it.exerciseId).length
            return <ExCard key={k} e={e} onClick={() => { setIdx(k); setListOpen(false) }}
              extra={`${n}/${it.sets} مجموعات`}
              right={it.status === 'done' ? <span className="chip ok">تم</span> : it.status === 'skipped' ? <span className="chip warn">تخطي</span> : undefined} />
          })}
        </div>
      </Sheet>
      <FinishSheet open={finishOpen} onClose={() => setFinishOpen(false)} session={session} setCount={sets.length} />
    </div>
  )
}

function ExercisePanel(props: { session: Session; index: number; sets: WorkSet[]; profile: Profile; onAdvance: () => void }) {
  const { session, index } = props
  const item = session.items[index]
  const e = getExercise(item.exerciseId)
  const mine = props.sets.filter((s) => s.exerciseId === e.id)
  const input = usePlanInput(props.profile)
  const hist = useLiveQuery(() => tr.exerciseHistory(e.id, 2, session.id), [e.id], null)
  const sug = useMemo(() => (hist && input ? suggest({ exercise: e, target: item, history: hist, ageGroup: input.ageGroup, experience: input.experience }) : null), [hist, input, e, item])
  const [w, setW] = useState<string>('')
  const [r, setR] = useState<string>('')
  const [err, setErr] = useState<string | null>(null)
  const [panel, setPanel] = useState<'none' | 'swap' | 'note'>('none')
  const [note, setNote] = useState(item.note)
  const seeded = useRef(false)

  // تعبئة مبدئية: آخر مجموعة في هذه الجلسة ← اقتراح المحرك ← آخر أداء
  useEffect(() => {
    if (seeded.current || !sug) return
    seeded.current = true
    const lastHere = mine[mine.length - 1]
    const lastW = lastHere?.weightKg ?? sug.weightKg ?? hist?.[0]?.sets.at(-1)?.weightKg ?? null
    setW(lastW != null ? String(lastW) : '')
    setR(String(lastHere?.reps ?? sug.reps[0]))
  }, [sug])

  const step = e.equipment.includes('dumbbell') ? 2 : 2.5
  const bump = (set: (v: string) => void, v: string, d: number, min = 0) => set(String(Math.max(min, Math.round(((parseFloat(v) || 0) + d) * 10) / 10)))
  const complete = mine.length >= item.sets

  const log = async () => {
    setErr(null)
    try {
      await tr.logSet(session.id, index, { weightKg: e.loaded && w !== '' ? parseFloat(w) : null, reps: r === '' ? null : Number(r) })
      if (mine.length + 1 >= item.sets) setTimeout(props.onAdvance, 350)
    } catch (x) { setErr((x as Error).message) }
  }

  if (panel === 'swap') {
    const alts = alternativesFor(e.id, availableEquipment(props.profile.gymType, props.profile.equipment))
    return (
      <section className="stack">
        <div className="mid">استبدال {e.ar}</div>
        {alts.length === 0 && <Note>لا توجد بدائل متاحة بأدواتك.</Note>}
        {alts.map((a) => <ExCard key={a.id} e={a} onClick={async () => { await tr.replaceItem(session.id, index, a.id); setPanel('none') }} />)}
        <button className="btn btn-ghost" onClick={() => setPanel('none')}>رجوع</button>
      </section>
    )
  }

  return (
    <section className="stack" style={{ gap: 12 }}>
      <div className="card ex-hero">
        <MuscleMap primary={e.primary} secondary={e.secondary} height={150} />
        <div className="stack" style={{ gap: 2, alignItems: 'center', textAlign: 'center' }}>
          <div className="mid" style={{ lineHeight: 1.3 }}>{e.ar}</div>
          {item.replacedFrom && <span className="faint">بديل عن {getExercise(item.replacedFrom).ar}</span>}
          <div className="row" style={{ gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
            <span className="chip"><span className="num">{item.sets}</span> × <span className="num">{fmtTarget(e, item.repsMin, item.repsMax)}</span></span>
            <span className="chip">راحة <span className="num">{fmtRest(item.restSec)}</span></span>
            {item.status === 'skipped' && <span className="chip warn">متخطى</span>}
          </div>
        </div>
        <div className="ex-tools">
          <Link to={`/train/ex/${e.id}`}><Info size={15} /> الشرح</Link>
          <button type="button" disabled={mine.length > 0} onClick={() => setPanel('swap')}><Repeat size={15} /> استبدال</button>
          <button type="button" onClick={() => setPanel(panel === 'note' ? 'none' : 'note')}><StickyNote size={15} /> ملاحظة</button>
        </div>
      </div>

      {sug && (
        <div className="note" style={{ background: 'var(--accent-soft)', color: 'var(--text)' }}>
          <span className="chip ok" style={{ flex: 'none' }}>{ACTION_AR[sug.action]}{sug.weightKg != null && sug.action !== 'hold' ? ` ${sug.weightKg} كجم` : ''}</span>
          <div className="small">
            {sug.reason}
            {hist?.[0] && <div className="faint num" dir="ltr" style={{ textAlign: 'right', display: 'block', marginTop: 2 }}>{hist[0].sets.map((s) => (s.weightKg ? `${s.weightKg}×${s.reps}` : `${s.reps}`)).join(' · ')} :آخر مرة</div>}
          </div>
        </div>
      )}

      <div className="card set-table" style={{ paddingBlock: 6 }}>
        <div className="set-row head"><span>#</span><span>{e.loaded ? 'كجم' : ''}</span><span>{e.measure === 'time' ? 'ثانية' : 'تكرار'}</span><span /></div>
        {mine.map((s, k) => (
          <div key={s.id} className="set-row">
            <span className="n num">{k + 1}</span>
            <span className="v num">{s.weightKg != null ? s.weightKg : <small className="faint">—</small>}</span>
            <span className="v num">{s.reps}</span>
            <button className="icon-btn" style={{ width: 32, height: 32 }} aria-label={`حذف المجموعة ${k + 1}`} onClick={() => tr.deleteSet(s.id)}><Trash2 size={14} /></button>
          </div>
        ))}
        {Array.from({ length: Math.max(0, item.sets - mine.length) }, (_, j) => (
          <div key={'p' + j} className={'set-row ' + (j === 0 ? 'current' : 'upcoming')}>
            <span className="n num">{mine.length + j + 1}</span>
            <span className="v num">{e.loaded ? (j === 0 ? w || '—' : '—') : ''}</span>
            <span className="v num">{j === 0 ? r || '—' : <small className="faint">{fmtTarget(e, item.repsMin, item.repsMax)}</small>}</span>
            <span />
          </div>
        ))}
      </div>

      <div className={e.loaded ? 'grid2' : ''}>
        {e.loaded && (
          <div className="stepper">
            <div className="val">
              <button type="button" aria-label="إنقاص الوزن" onClick={() => bump(setW, w, -step)}><Minus size={16} /></button>
              <input inputMode="decimal" value={w} onChange={(x) => setW(x.target.value)} aria-label="الوزن بالكيلو" placeholder="0" />
              <button type="button" aria-label="زيادة الوزن" onClick={() => bump(setW, w, step)}><Plus size={16} /></button>
            </div>
            <small>كجم</small>
          </div>
        )}
        <div className="stepper">
          <div className="val">
            <button type="button" aria-label="إنقاص" onClick={() => bump(setR, r, e.measure === 'time' ? -5 : -1, 1)}><Minus size={16} /></button>
            <input inputMode="numeric" value={r} onChange={(x) => setR(x.target.value)} aria-label={e.measure === 'time' ? 'الثواني' : 'التكرارات'} placeholder="0" />
            <button type="button" aria-label="زيادة" onClick={() => bump(setR, r, e.measure === 'time' ? 5 : 1)}><Plus size={16} /></button>
          </div>
          <small>{e.measure === 'time' ? 'ثانية' : 'تكرار'}</small>
        </div>
      </div>
      {err && <Note kind="danger">{err}</Note>}

      <button className={'btn btn-block ' + (complete ? 'btn-ghost' : 'btn-primary')} onClick={log}>
        {complete ? <><Plus size={18} /> مجموعة إضافية</> : <>سجّل المجموعة <span className="num">{mine.length + 1}</span></>}
      </button>

      {item.status === 'skipped'
        ? <button className="btn btn-ghost btn-sm" onClick={() => tr.unskipItem(session.id, index)}><Undo2 size={14} /> تراجع عن التخطي</button>
        : <button className="btn btn-ghost btn-sm" disabled={complete} onClick={async () => { await tr.skipItem(session.id, index); props.onAdvance() }}><SkipForward size={14} /> تخطي التمرين</button>}
      {panel === 'note' && (
        <div className="stack" style={{ gap: 8 }}>
          <textarea className="textarea" value={note} maxLength={500} onChange={(x) => setNote(x.target.value)} placeholder="مثال: ضبطت المقعد على 4" aria-label="ملاحظة التمرين" />
          <button className="btn btn-ghost btn-sm" onClick={async () => { await tr.setItemNote(session.id, index, note); setPanel('none') }}>حفظ الملاحظة</button>
        </div>
      )}
      {panel !== 'note' && item.note && <p className="faint">📝 {item.note}</p>}
    </section>
  )
}

function RestTimer({ session, now }: { session: Session; now: number }) {
  const left = session.restEndsAt ? Math.round((session.restEndsAt - now) / 1000) : null
  const buzzed = useRef<number | null>(null)
  useEffect(() => {
    if (left != null && left <= 0 && buzzed.current !== session.restEndsAt) {
      buzzed.current = session.restEndsAt
      try { navigator.vibrate?.([200, 100, 200]) } catch { /* غير مدعوم */ }
    }
  }, [left, session.restEndsAt])
  if (left == null || left < -120) return null
  const over = left <= 0
  const pct = session.restTotal ? Math.max(0, Math.min(1, left / session.restTotal)) : 0
  return (
    <div className={'rest' + (over ? ' over' : '')} role="timer" aria-live="polite">
      <div className="rest-inner">
        <div>
          <div className="faint">{over ? 'انتهت الراحة' : 'راحة'}</div>
          <div className="t num">{over ? '+' + mmss(-left) : mmss(left)}</div>
        </div>
        <div className="bar"><i style={{ width: `${pct * 100}%` }} /></div>
        {!over && <button className="btn btn-ghost btn-sm" onClick={() => tr.extendRest(session.id, 15)}>+15</button>}
        <button className="btn btn-primary btn-sm" onClick={() => tr.setRest(session.id, null)}>{over ? 'تم' : 'تخطي'}</button>
      </div>
    </div>
  )
}

function FinishSheet(props: { open: boolean; onClose: () => void; session: Session; setCount: number }) {
  const [effort, setEffort] = useState<Effort | null>(null)
  const [pain, setPain] = useState(false)
  const [note, setNote] = useState('')
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const left = props.session.items.filter((x) => x.status === 'todo').length
  return (
    <Sheet open={props.open} title="إنهاء الجلسة" onClose={props.onClose}>
      <div className="stack">
        {left > 0 && <Note kind="warn">باقي <span className="num">{left}</span> تمارين لم تُسجَّل؛ ستُحفظ كغير منجزة.</Note>}
        <Seg label="كيف كانت صعوبة الجلسة؟" value={effort} onChange={setEffort}
          options={[{ value: 'easy', label: 'سهلة' }, { value: 'ok', label: 'مناسبة' }, { value: 'hard', label: 'صعبة' }, { value: 'very_hard', label: 'صعبة جدًا' }]} />
        <label className="row small" style={{ gap: 8 }}>
          <input type="checkbox" checked={pain} onChange={(x) => setPain(x.target.checked)} /> شعرت بألم غير طبيعي (مفصل/حاد)
        </label>
        {pain && <Note kind="warn">لن يقترح التطبيق زيادة الحمل للتمارين المتأثرة. إذا استمر الألم أو كان حادًا، راجع مختصًا.</Note>}
        <textarea className="textarea" placeholder="ملاحظة عامة (اختياري)" value={note} onChange={(x) => setNote(x.target.value)} maxLength={1000} aria-label="ملاحظة الجلسة" />
        <button className="btn btn-primary" disabled={props.setCount === 0} onClick={async () => { justFinished = props.session.id; try { await tr.finishSession(props.session.id, { effort, pain, note }) } catch { justFinished = null } }}>
          <Check size={18} /> حفظ وإنهاء
        </button>
        {props.setCount === 0 && <p className="faint">سجّل مجموعة واحدة على الأقل لحفظ الجلسة.</p>}
        {!confirmDiscard
          ? <button className="btn btn-danger" onClick={() => setConfirmDiscard(true)}>إلغاء الجلسة</button>
          : <button className="btn btn-danger" onClick={async () => { await tr.discardSession(props.session.id) }}>تأكيد الإلغاء — لن تُحسب في السجل</button>}
      </div>
    </Sheet>
  )
}
