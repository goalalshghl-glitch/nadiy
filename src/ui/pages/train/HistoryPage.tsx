import { Link } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../../db/db'
import * as tr from '../../../db/training'
import { fmtDate } from '../../labels'
import { BackHeader } from './common'

export default function HistoryPage() {
  const rows = useLiveQuery(async () => {
    const ss = await tr.doneSessions()
    return Promise.all(ss.map(async (s) => ({ s, n: (await tr.setsFor(s.id)).length })))
  }, [], [])
  const discarded = useLiveQuery(async () => (await db.sessions.where('status').equals('discarded').count()), [], 0)
  return (
    <div className="page">
      <BackHeader title="سجل الجلسات" />
      {rows.length === 0 && <p className="muted" style={{ textAlign: 'center', padding: 24 }}>لم تُنهِ أي جلسة بعد.</p>}
      <section className="card list" style={{ paddingBlock: 4, display: rows.length ? undefined : 'none' }}>
        {rows.map(({ s, n }) => {
          const mins = s.endedAt ? Math.round((new Date(s.endedAt).getTime() - new Date(s.startedAt).getTime()) / 60000) : 0
          return (
            <Link key={s.id} to={`/train/s/${s.id}`} className="list-item" style={{ color: 'inherit', textDecoration: 'none' }}>
              <div className="grow">
                <div style={{ fontWeight: 600 }}>{s.dayName}</div>
                <div className="faint">{fmtDate(s.date)} · <span className="num">{mins}</span> د · <span className="num">{n}</span> مجموعة</div>
              </div>
              <ChevronLeft size={18} className="faint" />
            </Link>
          )
        })}
      </section>
      {discarded > 0 && <p className="faint">جلسات ملغاة (لا تُحسب): <span className="num">{discarded}</span></p>}
    </div>
  )
}
