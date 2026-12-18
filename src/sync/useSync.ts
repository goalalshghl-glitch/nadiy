// تشغيل المزامنة تلقائيًا: عند الدخول، عند عودة الاتصال، عند فتح التطبيق، وكل دقيقتين.
import { useEffect, useSyncExternalStore } from 'react'
import { getClient } from '../auth/supabase'
import { getMeta, syncNow, type SyncReport } from './sync'
import { SupabaseRemote } from './supabaseRemote'

export interface SyncState { status: 'off' | 'idle' | 'syncing' | 'error' | 'offline'; last: SyncReport | null; error: string | null }
let state: SyncState = { status: 'off', last: null, error: null }
const subs = new Set<() => void>()
const set = (p: Partial<SyncState>) => { state = { ...state, ...p }; subs.forEach((f) => f()) }
export const useSyncState = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => state)

export async function runSync(): Promise<void> {
  const c = getClient()
  if (!c) return
  if (!navigator.onLine) return set({ status: 'offline' })
  const supabase = await c
  const { data } = await supabase.auth.getSession()
  if (!data.session) return set({ status: 'off' })
  set({ status: 'syncing', error: null })
  try {
    const meta = await getMeta()
    const last = await syncNow(new SupabaseRemote(supabase, meta.deviceId))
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

export async function deleteAccount() {
  const c = getClient()
  if (!c) throw new Error('الحساب غير مُفعّل')
  const supabase = await c
  const { error } = await supabase.rpc('delete_my_account')
  if (error) throw new Error('تعذّر حذف الحساب: ' + error.message)
  await supabase.auth.signOut()
}
