import { Fragment, useState } from 'react'
import { Copy, Download, LogIn, LogOut, Moon, RefreshCw, Sun, Trash2, UserX } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { deleteAccount, runSync, signOutAndWipe, stopPhotoUpload, useSyncState } from '../../sync/useSync'
import { currentSpace, GUEST } from '../../auth/space'
import { allowPhotos, dismissConflict, photosAllowed, openConflicts, restoreOther } from '../../sync/sync'
import * as repo from '../../db/repo'
import { listPhotos } from '../../db/progress'
import { authEnabled, googleReady, accountEmail, leave, signInWithGoogle } from '../../auth/supabase'
import { REFERENCES } from '../../references/references'
import { Note, Seg, Sheet } from '../components/ui'
import { applyTheme, type Theme } from '../theme'

export default function Settings({ theme, setTheme }: { theme: Theme; setTheme: (t: Theme) => void }) {
  const signedIn = currentSpace() !== GUEST
  const [out, setOut] = useState(false)
  const [busy, setBusy] = useState(false)
  const photosOn = useLiveQuery(photosAllowed, [], false)
  const photoCount = useLiveQuery(async () => (await listPhotos()).length, [], 0)
  const [wipe, setWipe] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [delAcc, setDelAcc] = useState(false)
  const [copied, setCopied] = useState(false)
  const sync = useSyncState()
  const conflicts = useLiveQuery(openConflicts, [], [])

  async function act(fn: () => Promise<unknown>) {
    setBusy(true); setErr(null)
    try { await fn() } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }
  async function exportData() {
    const data = await repo.exportAll()
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `nadiy-export-${repo.today()}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }
  async function copyData() {
    try { await navigator.clipboard.writeText(JSON.stringify(await repo.exportAll())); setCopied(true) } catch { setErr('تعذّر النسخ في هذا المتصفح') }
  }

  return (
    <div className="page">
      <h1 className="page-title">الإعدادات</h1>

      <div className="section-title">المظهر</div>
      <section className="card">
        <Seg value={theme} onChange={(t) => { setTheme(t); applyTheme(t); repo.setSetting('theme', t) }}
          options={[{ value: 'dark', label: 'داكن' }, { value: 'light', label: 'فاتح' }]} />
        <div className="row faint" style={{ marginTop: 8, gap: 6 }}>{theme === 'dark' ? <Moon size={14} /> : <Sun size={14} />} الوضع الداكن هو الافتراضي</div>
      </section>

      <div className="section-title">الحساب والمزامنة</div>
      <section className="card stack">
        {!authEnabled ? (
          <Note kind="info">تسجيل الدخول بـ Google يُفعَّل بعد ربط الخادم. حتى ذلك الحين بياناتك محفوظة على هذا الجهاز وتعمل بدون إنترنت.</Note>
        ) : signedIn ? (
          <>
            <div><div className="faint">مسجّل باسم</div><div style={{ fontWeight: 600 }}>{accountEmail()}</div></div>
            <div className="row between">
              <span className="small">{sync.status === 'syncing' ? 'جارٍ المزامنة…' : sync.status === 'offline' ? 'دون اتصال — ستتم المزامنة عند عودة الإنترنت' : sync.status === 'error' ? 'فشلت المزامنة' : sync.last ? `آخر مزامنة: ${new Date(sync.last.at).toLocaleTimeString('ar-SA-u-nu-latn', { hour: '2-digit', minute: '2-digit' })}` : 'لم تتم مزامنة بعد'}</span>
              <button className="btn btn-ghost btn-sm" disabled={sync.status === 'syncing'} onClick={() => runSync()}><RefreshCw size={14} /> مزامنة الآن</button>
            </div>
            {sync.error && <Note kind="warn">{sync.error}</Note>}
            <div className="stack">
              <div className="faint">بياناتك في مساحة خاصة بحسابك، ولا تظهر لأي حساب ثاني على هذا الجهاز.</div>
              <div style={{ fontWeight: 600 }}>صور التقدم</div>
              <Seg value={photosOn ? 'on' : 'off'} onChange={(v) => { if ((v === 'on') !== photosOn) act(async () => { if (v === 'on') { await allowPhotos(); await runSync() } else await stopPhotoUpload() }) }}
                options={[{ value: 'off', label: 'على جهازي فقط' }, { value: 'on', label: 'احفظها في حسابي' }]} />
              <div className="faint">{photosOn ? 'صورك محفوظة في حسابك وتشوفها من أجهزتك. لو رجعت «على جهازي فقط» تنحذف من الخادم.' : 'صورك ما تطلع من هذا الجهاز.'}</div>
            </div>
            <button className="btn btn-ghost btn-block" onClick={() => { setErr(null); setOut(true) }}><LogOut size={16} /> تسجيل الخروج</button>
            <button className="btn btn-danger btn-block" onClick={() => setDelAcc(true)}><UserX size={16} /> حذف حسابي وبياناتي من الخادم</button>
          </>
        ) : (
          <>
            <button className="btn btn-primary btn-block" disabled={!googleReady} onClick={() => signInWithGoogle().catch((e) => setErr(e.message))}><LogIn size={16} /> الدخول بحساب Google</button>
            {!googleReady && <Note kind="info">الخادم جاهز، وتسجيل Google قيد التفعيل (ينتظر ربط مفتاح Google). بياناتك محفوظة على هذا الجهاز وتعمل بدون إنترنت.</Note>}
          </>
        )}
        {err && <Note kind="danger">{err}</Note>}
      </section>

      {conflicts.length > 0 && <>
        <div className="section-title">تعارضات المزامنة</div>
        <section className="card stack">
          <p className="faint">عُدّل نفس السجل على جهازين. احتفظنا بالأحدث، والنسخة الأخرى محفوظة هنا ولم تُحذف.</p>
          {conflicts.map((c) => (
            <div key={c.id} className="list-item" style={{ alignItems: 'flex-start' }}>
              <div className="grow small">{CONFLICT_AR[c.tbl] ?? c.tbl} · احتُفظ بنسخة {c.kept === 'local' ? 'هذا الجهاز' : 'الجهاز الآخر'}<div className="faint">{new Date(c.at).toLocaleString('ar-SA-u-ca-gregory-nu-latn')}</div></div>
              <button className="btn btn-ghost btn-sm" onClick={() => restoreOther(c.id)}>استرجاع الأخرى</button>
              <button className="btn btn-ghost btn-sm" onClick={() => dismissConflict(c.id)}>تجاهل</button>
            </div>
          ))}
        </section>
      </>}

      <div className="section-title">ما يعمل دون إنترنت</div>
      <section className="card offline-table">
        {OFFLINE.map(([k, v]) => <Fragment key={k}><span>{k}</span><span className={v ? 'y' : 'n'}>{v ? 'يعمل' : 'يحتاج إنترنت'}</span></Fragment>)}
      </section>

      <div className="section-title">بياناتك</div>
      <section className="card stack">
        <button className="btn btn-ghost btn-block" onClick={exportData}><Download size={16} /> تصدير بياناتي (JSON)</button>
        <button className="btn btn-ghost btn-block" onClick={copyData}><Copy size={16} /> {copied ? 'تم النسخ' : 'نسخ بياناتي'}</button>
        {!signedIn && <button className="btn btn-danger btn-block" onClick={() => setWipe(true)}><Trash2 size={16} /> حذف كل بياناتي من هذا الجهاز</button>}
      </section>

      <div className="section-title">المراجع العلمية المستخدمة</div>
      <section className="card list">
        {Object.values(REFERENCES).map((r) => (
          <div className="list-item" key={r.id} style={{ alignItems: 'flex-start' }}>
            <div className="grow">
              <div style={{ fontWeight: 600, fontSize: 'var(--fs-sm)' }}>{r.recommendationType}</div>
              <a className="faint" href={r.url} target="_blank" rel="noreferrer" style={{ color: 'var(--text-3)' }}>{r.authority}{r.publishedAt ? ` (${r.publishedAt})` : ''}</a>
              <div className="faint">الفئة: {r.ageRange} · الحدود: {r.evidenceLimits}</div>
            </div>
          </div>
        ))}
      </section>

      <p className="faint">ناديي لا يقدّم تشخيصًا طبيًا ولا علاجًا غذائيًا. راجع مختصًا عند وجود حالة صحية. · الإصدار 1.0</p>

      <Sheet open={wipe} title="حذف كل البيانات؟" onClose={() => setWipe(false)}>
        <div className="stack">
          <p className="muted">سيُحذف كل شيء من هذا الجهاز نهائيًا (الملف، القياسات، التمارين، التغذية، الصور). ننصح بتصدير نسخة أولًا.</p>
          <button className="btn btn-danger btn-block" onClick={async () => { await repo.wipeAll(); setWipe(false) }}>حذف نهائي</button>
          <button className="btn btn-ghost btn-block" onClick={() => setWipe(false)}>إلغاء</button>
        </div>
      </Sheet>
      <Sheet open={out} title="تسجيل الخروج" onClose={() => setOut(false)}>
        <div className="stack">
          <p className="muted">بياناتك محفوظة في حسابك وترجع لك أول ما تدخل من جديد.</p>
          {photoCount > 0 && !photosOn && <Note kind="warn">عندك {photoCount} من صور التقدم محفوظة على هذا الجهاز فقط. لو مسحت بياناتك من الجهاز تنحذف الصور نهائيًا.</Note>}
          {err && <Note kind="danger">{err}</Note>}
          <button className="btn btn-primary btn-block" disabled={busy} onClick={() => act(() => signOutAndWipe())}>{busy ? 'لحظة…' : 'اخرج وامسح بياناتي من هذا الجهاز'}</button>
          <button className="btn btn-ghost btn-block" disabled={busy} onClick={() => act(() => leave(false))}>اخرج وخلها مخفية على الجهاز</button>
          <p className="faint">إذا الجهاز مو لك، اختر المسح.</p>
        </div>
      </Sheet>
      <Sheet open={delAcc} title="حذف الحساب؟" onClose={() => setDelAcc(false)}>
        <div className="stack">
          <p className="muted">سيُحذف حسابك وكل بياناتك من الخادم نهائيًا ولا يمكن التراجع. وتُمسح نسخته من هذا الجهاز أيضًا، ومعها صور التقدم.</p>
          <button className="btn btn-danger btn-block" onClick={async () => { try { await deleteAccount(); setDelAcc(false) } catch (e) { setErr((e as Error).message); setDelAcc(false) } }}>حذف الحساب نهائيًا</button>
          <button className="btn btn-ghost btn-block" onClick={() => setDelAcc(false)}>إلغاء</button>
        </div>
      </Sheet>
    </div>
  )
}

const CONFLICT_AR: Record<string, string> = { measurements: 'قياس', goals: 'هدف', plans: 'جدول', sessions: 'جلسة', sets: 'مجموعة', foodLogs: 'وجبة', customFoods: 'طعام', savedMeals: 'وجبة محفوظة', profile: 'الملف', commitment: 'الالتزام', water: 'الماء', photos: 'صورة' }
const OFFLINE: [string, boolean][] = [
  ['الملف والقياسات والأهداف', true], ['جدول التمارين وتسجيل الجلسات ومؤقت الراحة', true], ['مكتبة التمارين', true],
  ['حساب الاحتياج الغذائي وتسجيل الطعام', true], ['الإحصائيات والرسوم وصور التقدم', true], ['الأسئلة السريعة في المساعد', true],
  ['الباركود لمنتج جديد (المحفوظ يعمل)', false], ['المساعد الذكي (الأسئلة المكتوبة)', false], ['تسجيل الدخول والمزامنة', false],
]
