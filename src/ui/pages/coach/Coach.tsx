import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, Send, Sparkles } from 'lucide-react'
import type { Profile } from '../../../db/db'
import { QUICK, askCoach, buildContext, localAnswer, ungroundedNumbers, type ChatMsg, type CoachContext } from '../../../assistant/coach'
import { authEnabled } from '../../../auth/supabase'
import { Note } from '../../components/ui'
import { BackHeader } from '../train/common'

export default function Coach({ profile }: { profile: Profile }) {
  const [msgs, setMsgs] = useState<ChatMsg[]>([])
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const ctx = useRef<CoachContext | null>(null)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [msgs])
  const context = async () => (ctx.current = await buildContext(profile))

  const quick = async (i: (typeof QUICK)[number]) => {
    const c = await context()
    setMsgs((m) => [...m, { role: 'user', text: i.q }, { role: 'assistant', text: localAnswer(i.intent, c), local: true }])
  }
  const send = async () => {
    const text = q.trim()
    if (!text || busy) return
    setQ(''); setBusy(true)
    const hist = msgs
    setMsgs((m) => [...m, { role: 'user', text }])
    try {
      const c = await context()
      const a = await askCoach(text, hist, c)
      setMsgs((m) => [...m, { role: 'assistant', text: a, ungrounded: ungroundedNumbers(a, c) }])
    } catch (e) {
      setMsgs((m) => [...m, { role: 'assistant', text: (e as Error).message, local: true }])
    } finally { setBusy(false) }
  }

  return (
    <div className="page coach">
      <BackHeader title="المساعد" to="/" />
      <Note kind="info">يجيب من بياناتك ومراجع التطبيق فقط، ولا يخترع أرقامًا. الأرقام الحساسة يحسبها محرك التطبيق. ليس بديلًا عن مختص.</Note>
      <div className="chips-scroll">{QUICK.map((i) => <button key={i.intent} className="pill sm" onClick={() => quick(i)}>{i.q}</button>)}</div>
      <div className="chat">
        {msgs.length === 0 && <div className="chat-empty"><Sparkles size={28} /><p>اختر سؤالًا سريعًا (يعمل دون إنترنت) أو اكتب سؤالك.</p>{!authEnabled && <p className="faint">الأسئلة المكتوبة تحتاج تفعيل الخادم وتسجيل الدخول.</p>}</div>}
        {msgs.map((m, i) => (
          <div key={i} className={'msg ' + m.role}>
            <div className="bubble">{m.text}</div>
            {m.local && m.role === 'assistant' && <span className="faint" style={{ fontSize: 11 }}>من محرك التطبيق</span>}
            {m.ungrounded && m.ungrounded.length > 0 && <div className="warn-line"><AlertTriangle size={12} /> أرقام غير موجودة في بياناتك: <span className="num">{m.ungrounded.join('، ')}</span> — تعامل معها بحذر.</div>}
          </div>
        ))}
        {busy && <div className="msg assistant"><div className="bubble typing">…</div></div>}
        <div ref={end} />
      </div>
      <form className="chat-input" onSubmit={(e) => { e.preventDefault(); send() }}>
        <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="اسأل عن خطتك، تمرين، وجبة…" aria-label="سؤالك" maxLength={1000} />
        <button className="icon-btn" style={{ background: 'var(--accent)', color: 'var(--accent-ink)', width: 50, height: 50 }} disabled={busy || !q.trim()} aria-label="إرسال"><Send size={18} style={{ transform: 'scaleX(-1)' }} /></button>
      </form>
    </div>
  )
}
