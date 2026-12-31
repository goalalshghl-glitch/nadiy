// تسجيل الدخول عبر Google (Supabase Auth).
// المفتاح هنا هو المفتاح العام (anon/publishable) فقط — مصمم ليكون في الواجهة،
// والحماية الفعلية عبر سياسات RLS (supabase/migrations). لا يوجد أي مفتاح سري (service_role) في الواجهة.
// مكتبة Supabase تُحمَّل عند الحاجة فقط (لا تثقل التطبيق دون حساب).
import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { currentSpace, GUEST, mustReload, openSpace, runPendingWipes, scheduleWipe, storedUser } from './space'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
export const authEnabled = !!(url && key)
/** تسجيل Google جاهز فعليًا (المزوّد مفعّل في Supabase) */
export const googleReady = authEnabled && import.meta.env.VITE_GOOGLE_READY === 'true'

const STORAGE_KEY = authEnabled ? `sb-${new URL(url!).hostname.split('.')[0]}-auth-token` : ''
const readStored = () => { try { return authEnabled ? storedUser(localStorage.getItem(STORAGE_KEY)) : null } catch { return null } }
export const accountEmail = () => readStored()?.email ?? null

let client: Promise<SupabaseClient> | null = null
export function getClient(): Promise<SupabaseClient> | null {
  if (!authEnabled) return null
  client ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(url!, key!, { auth: { persistSession: true, autoRefreshToken: true, flowType: 'pkce', storageKey: STORAGE_KEY } }))
  return client
}

export function useSession() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(!authEnabled)
  useEffect(() => {
    const c = getClient()
    if (!c) return
    let unsub = () => {}
    c.then((sb) => {
      sb.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true) })
      const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s))
      unsub = () => data.subscription.unsubscribe()
    })
    return () => unsub()
  }, [])
  return { session, ready }
}

export async function signInWithGoogle() {
  const c = getClient()
  if (!c) throw new Error('تسجيل الدخول غير مُفعّل')
  const { error } = await (await c).auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin + window.location.pathname, queryParams: { prompt: 'select_account' } } })
  if (error) throw error
}

let leaving = false

/** قبل رسم أي شاشة: نحدد صاحب الجهاز الآن ونفتح مساحته وحدها */
export async function boot() {
  try { await runPendingWipes() } catch { /* يُعاد في الفتح القادم */ }
  const c = getClient()
  if (c && /[?&]code=/.test(location.search)) {
    // رجوع من Google: ننتظر اكتمال الدخول كي لا تظهر مساحة الزائر لحظة
    await Promise.race([c.then((sb) => sb.auth.getSession()), new Promise((r) => setTimeout(r, 15000))]).catch(() => null)
  }
  openSpace(readStored()?.id ?? GUEST)
  c?.then((sb) => sb.auth.onAuthStateChange((e, s) => {
    if (!leaving && mustReload(e, s?.user.id ?? null)) location.reload()
  })).catch(() => null)
}

/** الخروج من الحساب. wipe: يمسح نسخته من هذا الجهاز */
export async function leave(wipe: boolean) {
  leaving = true
  if (wipe) scheduleWipe(currentSpace())
  try {
    const c = getClient()
    if (c) await (await c).auth.signOut({ scope: 'local' })
  } catch { /* دون إنترنت */ }
  try { localStorage.removeItem(STORAGE_KEY) } catch { /* التخزين غير متاح */ }
  location.replace(location.pathname) // المسح يكتمل في بداية الفتح
}
