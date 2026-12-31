// مساحة مستقلة لكل حساب على نفس الجهاز.
// كل حساب له قاعدة بيانات محلية باسمه، والزائر له قاعدته. لا تُفتح إلا قاعدة واحدة طوال عمر الصفحة:
// أي تغيّر في الحساب يعيد تحميل الصفحة، فلا يبقى في الذاكرة شيء من الحساب السابق ولا تكمل عملية قديمة في قاعدة غيره.
import Dexie from 'dexie'
import { NadiyDB, _useDb, db } from '../db/db'
import { exclusive, resetPushCursor } from '../sync/sync'

export const GUEST = 'guest'
export const GUEST_DB = 'nadiy'
const WIPE_KEY = 'nadiy-wipe'
const UID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

export function dbNameFor(space: string): string {
  if (space === GUEST) return GUEST_DB
  if (!UID.test(space)) throw new Error('معرّف حساب غير صالح')
  return 'nadiy-u-' + space.toLowerCase()
}

let space = GUEST
export const currentSpace = () => space

export function openSpace(s: string) {
  const name = dbNameFor(s)
  space = s
  if (db.name !== name) _useDb(new NadiyDB(name))
}

/** صاحب الجلسة المحفوظة على الجهاز — يُقرأ دون إنترنت، فيفتح حسابه حتى لو انتهت صلاحية الجلسة وهو غير متصل */
export function storedUser(raw: string | null): { id: string; email: string | null } | null {
  try {
    const u = JSON.parse(raw ?? '')?.user
    return UID.test(u?.id) ? { id: u.id, email: u.email ?? null } : null
  } catch { return null }
}

/** هل تغيّر صاحب الصفحة؟ (الجلسة الفارغة وحدها قد تعني «دون إنترنت» فلا تكفي) */
export function mustReload(event: string, uid: string | null, s = space): boolean {
  if (uid) return uid !== s
  return event === 'SIGNED_OUT' && s !== GUEST
}

// ---------- مسح نسخة الجهاز (يُسجَّل أولًا كي يكتمل حتى لو أُغلق التطبيق في منتصفه) ----------
const pending = (): string[] => { try { return JSON.parse(localStorage.getItem(WIPE_KEY) ?? '[]') } catch { return [] } }
export function scheduleWipe(s: string) {
  localStorage.setItem(WIPE_KEY, JSON.stringify([...new Set([...pending(), dbNameFor(s)])]))
}
export async function runPendingWipes() {
  const names = pending()
  if (!names.length) return
  for (const n of names) await Dexie.delete(n)
  localStorage.removeItem(WIPE_KEY)
}

// ---------- بيانات الزائر ----------
const MOVED = ['profile', 'measurements', 'goals', 'plans', 'sessions', 'sets', 'foodLogs', 'customFoods', 'savedMeals', 'favorites', 'nutritionPlans', 'water', 'commitment', 'pauses', 'photos'] as const

export async function guestHasData(): Promise<boolean> {
  const g = new NadiyDB(GUEST_DB)
  try { return !!(await g.profile.get('me')) } finally { g.close() }
}

/** ينقل بيانات الزائر إلى الحساب الحالي ثم يمسحها من مساحة الزائر. لا يعمل إلا على حساب فاضٍ. */
export async function adoptGuest(): Promise<void> {
  if (space === GUEST) throw new Error('لا يوجد حساب')
  await exclusive(async () => {
    if (await db.profile.get('me')) throw new Error('الحساب فيه بيانات')
    const g = new NadiyDB(GUEST_DB)
    try {
      const rows = await Promise.all(MOVED.map((t) => g.table(t).toArray()))
      await db.transaction('rw', db.tables, async () => {
        for (let i = 0; i < MOVED.length; i++) await db.table(MOVED[i]).bulkPut(rows[i])
        await resetPushCursor()
      })
      await g.transaction('rw', g.tables, () => Promise.all(g.tables.map((t) => t.clear())))
    } finally { g.close() }
  })
}
