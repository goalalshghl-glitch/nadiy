// تشغيل المزامنة تلقائيًا: عند الدخول، عند عودة الاتصال، عند فتح التطبيق، وكل دقيقتين.
import { useEffect, useSyncExternalStore } from 'react'
import { getClient, leave } from '../auth/supabase'
import { currentSpace, GUEST } from '../auth/space'
import { getMeta, stopPhotos, syncNow, type SyncReport } from './sync'
import { SupabaseRemote } from './supabaseRemote'

export interface SyncState { status: 'off' | 'idle' | 'syncing' | 'error' | 'offline'; last: SyncReport | null; error: string | null }
let state: SyncState = { status: 'off', last: null, error: null }
const subs = new Set<() => void>()
const set = (p: Partial<SyncState>) => { state = { ...state, ...p }; subs.forEach((f) => f()) }
export const useSyncState = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => state)

export async function runSync(): Promise<void> {
  const c = getClient()
  if (!c || currentSpace() === GUEST) return
  if (!navigator.onLine) return set({ status: 'offline' })
  const supabase = await c
  const { data } = await supabase.auth.getSession()
  if (!data.session) return set({ status: 'error', error: 'تعذّر الوصول إلى جلستك. تأكد من الإنترنت، أو اخرج وادخل من جديد.' })
  if (data.session.user.id !== currentSpace()) return // حساب آخر؛ الصفحة ستُعاد
  set({ status: 'syncing', error: null })
  try {
    const meta = await getMeta()
    const last = await syncNow(new SupabaseRemote(supabase, meta.deviceId, currentSpace()))
    set({ status: 'idle', last })
  } catch (e) {
    set({ status: navigator.onLine ? 'error' : 'offline', error: (e as Error).message })
  }
}

export function useAutoSync(signedIn: boolean) {
  useEffect(() => {
    if (!signedIn) { set({ status: 'off' }); return }
    runSync()
    const t = setInterval(runSync, 120000)
    const onVis = () => document.visibilityState === 'visible' && runSync()
    const onOff = () => set({ status: 'offline' })
    addEventListener('online', runSync); addEventListener('offline', onOff); document.addEventListener('visibilitychange', onVis)
    return () => { clearInterval(t); removeEventListener('online', runSync); removeEventListener('offline', onOff); document.removeEventListener('visibilitychange', onVis) }
  }, [signedIn])
}

export async function stopPhotoUpload() {
  const c = getClient()
  if (!c || currentSpace() === GUEST) return
  await stopPhotos(new SupabaseRemote(await c, (await getMeta()).deviceId, currentSpace()))
}

/** خروج مع مسح نسخة الجهاز — لا يمسح إلا بعد نجاح مزامنة أخيرة */
export async function signOutAndWipe(force = false) {
  if (!force) {
    await runSync()
    if (state.status !== 'idle') throw new Error('ما قدرنا نحفظ آخر تعديلاتك في حسابك، فما مسحنا شي. تأكد من الإنترنت وجرّب مرة ثانية.')
  }
  await leave(true)
}

export async function deleteAccount() {
  const c = getClient()
  if (!c) throw new Error('الحساب غير مُفعّل')
  const supabase = await c
  const { data } = await supabase.auth.getSession()
  if (!data.session || data.session.user.id !== currentSpace()) throw new Error('ادخل حسابك من جديد ثم احذفه')
  const { error } = await supabase.rpc('delete_my_account')
  if (error) throw new Error('تعذّر حذف الحساب: ' + error.message)
  await leave(true)
}
