// تسجيل الدخول عبر Google (Supabase Auth).
// المفتاح هنا هو المفتاح العام (anon/publishable) فقط — مصمم ليكون في الواجهة،
// والحماية الفعلية عبر سياسات RLS (supabase/migrations). لا يوجد أي مفتاح سري (service_role) في الواجهة.
// مكتبة Supabase تُحمَّل عند الحاجة فقط (لا تثقل التطبيق دون حساب).
import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
export const authEnabled = !!(url && key)
/** تسجيل Google جاهز فعليًا (المزوّد مفعّل في Supabase) */
export const googleReady = authEnabled && import.meta.env.VITE_GOOGLE_READY === 'true'

let client: Promise<SupabaseClient> | null = null
export function getClient(): Promise<SupabaseClient> | null {
  if (!authEnabled) return null
  client ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(url!, key!, { auth: { persistSession: true, autoRefreshToken: true } }))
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
  const { error } = await (await c).auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin + window.location.pathname } })
  if (error) throw error
}

export async function signOut() {
  const c = getClient()
  if (c) await (await c).auth.signOut()
}
