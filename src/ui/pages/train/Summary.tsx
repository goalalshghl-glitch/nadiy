import { Link, Navigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import type { Profile } from '../../../db/db'
import { db } from '../../../db/db'
import * as tr from '../../../db/training'
import { ACTION_AR, suggest } from '../../../engine/progression'
import { getExercise } from '../../../workouts/library'
import { getReference } from '../../../references/references'
import { fmtDate } from '../../labels'
import { BackHeader, usePlanInput } from './common'

const EFFORT_AR = { easy: 'سهلة', ok: 'مناسبة', hard: 'صعبة', very_hard: 'صعبة جدًا' } as const

export default function Summary({ profile }: { profile: Profile }) {
  const { id = '' } = useParams()
  const input = usePlanInput(profile)
  const data = useLiveQuery(async () => {
    const s = await db.sessions.get(id)
    if (!s) return undefined
    const sets = await tr.setsFor(id)
    const hist: Record<string, Awaited<ReturnType<typeof tr.exerciseHistory>>> = {}
    for (const it of s.items) hist[it.exerciseId] = await tr.exerciseHistory(it.exerciseId, 2)
    return { s, sets, hist }
  }, [id], null)
  if (data === null) return null
  if (!data) return <Navigate to="/train" />
  const { s, sets, hist } = data
  const mins = s.endedAt ? Math.round((new Date(s.endedAt).getTime() - new Date(s.startedAt).getTime()) / 60000) : null
  const refs = new Set<string>()

  return (
    <div className="page">
      <BackHeader title="ملخص الجلسة" to="/train/history" />
      <section className="card accent stack" style={{ gap: 4 }}>
        <div className="mid">{s.dayName}</div>
        <div className="small">{fmtDate(s.date)}{s.status === 'discarded' && ' · ملغاة'}{s.effort && ` · ${EFFORT_AR[s.effort]}`}</div>
      </section>
      <div className="stat3">
        <div><b className="num">{mins ?? '—'}</b><span>دقيقة</span></div>
        <div><b className="num">{sets.length}</b><span>مجموعة</span></div>
        <div><b className="num">{tr.sessionVolume(sets).toLocaleString('en')}</b><span>حجم (كجم)</span></div>
      </div>
      {s.note && <p className="muted">{s.note}</p>}

      <div className="section-title">التمارين واقتراح الجلسة القادمة</div>
      {s.items.map((it, k) => {
        const e = getExercise(it.exerciseId)
        const mine = sets.filter((x) => x.exerciseId === it.exerciseId)
        const sug = input && s.status === 'done' && mine.length && hist[it.exerciseId][0]?.sessionId === s.id && !['warmup', 'mobility'].includes(e.pattern)
          ? suggest({ exercise: e, target: it, history: hist[it.exerciseId], ageGroup: input.ageGroup, experience: input.experience }) : null
        if (sug) refs.add(sug.refId)
        return (
          <section key={k} className="card stack" style={{ gap: 6 }}>
            <div className="row between">
              <Link to={`/train/ex/${e.id}`} style={{ fontWeight: 700, color: 'inherit', textDecoration: 'none' }}>{e.ar}</Link>
              {it.status === 'skipped' ? <span className="chip warn">متخطى</span> : mine.length === 0 ? <span className="chip">لم يُسجَّل</span> : null}
            </div>
            {mine.length > 0 && <div className="faint num" dir="ltr" style={{ textAlign: 'right', display: 'block' }}>{mine.map((x) => (x.weightKg != null ? `${x.weightKg}kg × ${x.reps}` : `${x.reps}${e.measure === 'time' ? 's' : ''}`)).join('  ·  ')}</div>}
            {it.note && <div className="faint">📝 {it.note}</div>}
            {sug && <div className="small"><span className="chip ok">{ACTION_AR[sug.action]}{sug.weightKg != null && sug.action !== 'hold' ? ` ${sug.weightKg} كجم` : ''}</span> <span className="muted">{sug.reason}</span></div>}
          </section>
        )
      })}
      {refs.size > 0 && <p className="faint">قاعدة الاقتراح: Double progression — {[...refs].map((r) => getReference(r).authority).join('؛ ')}</p>}
      <Link to="/train" className="btn btn-primary">تم</Link>
    </div>
  )
}
