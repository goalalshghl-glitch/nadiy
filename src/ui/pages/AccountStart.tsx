// حساب مسجّل بلا ملف على هذا الجهاز: نحمّل بياناته أولًا، ولا نسأله من جديد إلا إذا كان حسابه فاضيًا فعلًا.
import { useEffect, useState } from 'react'
import { adoptGuest, guestHasData } from '../../auth/space'
import { accountEmail, leave } from '../../auth/supabase'
import { runSync, useSyncState } from '../../sync/useSync'
import { Note } from '../components/ui'
import Onboarding from './Onboarding'

export default function AccountStart() {
  const sync = useSyncState()
  const [guest, setGuest] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  useEffect(() => { guestHasData().then(setGuest, () => setGuest(false)) }, [])

  if (sync.last && guest === false) return <Onboarding />
  const failed = !sync.last && (sync.status === 'error' || sync.status === 'offline')

  return (
    <div className="app">
      <div className="page stack">
        <div className="faint">{accountEmail()}</div>
        {sync.last && guest ? (
          <>
            <h1 className="page-title">فيه بيانات على هذا الجهاز</h1>
            <p className="muted">أحد استخدم ناديي هنا بدون حساب. إذا كانت لك، انقلها لحسابك. وإذا مو لك، ابدأ من جديد وما راح نلمسها.</p>
            {err && <Note kind="danger">{err}</Note>}
            <button className="btn btn-primary btn-block" disabled={busy} onClick={async () => {
              setBusy(true)
              try { await adoptGuest(); runSync() } catch (e) { setErr((e as Error).message); setBusy(false) }
            }}>هذي بياناتي، انقلها لحسابي</button>
            <button className="btn btn-ghost btn-block" disabled={busy} onClick={() => setGuest(false)}>مو لي، ابدأ من جديد</button>
          </>
        ) : failed ? (
          <>
            <h1 className="page-title">ما قدرنا نحمّل بياناتك</h1>
            <Note kind="warn">{sync.status === 'offline' ? 'ما فيه إنترنت. بياناتك في حسابك، وتطلع أول ما يرجع الاتصال.' : sync.error}</Note>
            <button className="btn btn-primary btn-block" onClick={() => runSync()}>جرّب مرة ثانية</button>
            <button className="btn btn-ghost btn-block" onClick={() => leave(false)}>تسجيل الخروج</button>
          </>
        ) : <p className="muted" aria-busy="true">نحمّل بياناتك…</p>}
      </div>
    </div>
  )
}
