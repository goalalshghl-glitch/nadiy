// محرك المزامنة (Local-first): الجهاز هو المصدر الأول، والخادم نسخة مشتركة بين الأجهزة.
// - السحب: كل ما تغيّر على الخادم بعد آخر مؤشر (server_at).
// - الدفع: كل سجل تغيّر محليًا بعد آخر مزامنة ناجحة.
// - التعارض (تعديل نفس السجل على جهازين): يُحتفظ بالأحدث، وتُحفظ النسخة الأخرى في «التعارضات»
//   ليستعيدها المستخدم — لا تُفقد أي معلومة.
import type { Table } from 'dexie'
import { db } from '../db/db'

export interface RemoteRow {
  tbl: string
  id: string
  data: Record<string, unknown>
  updated_at: string
  deleted_at: string | null
  server_at?: string
}

export interface Remote {
  pull(since: string | null): Promise<RemoteRow[]>
  push(rows: RemoteRow[]): Promise<void>
  /** يحذف كل نسخ جدول من الخادم لهذا المستخدم */
  removeTable(tbl: string): Promise<void>
}

type AnyRow = Record<string, unknown>
interface Spec { name: string; table: () => Table<AnyRow, string>; key: string; updated: string; deleted: string | null }

// الجداول المتزامنة. الإعدادات المحلية (المظهر) والتعارضات تبقى على الجهاز.
export const SPECS: Spec[] = [
  { name: 'profile', key: 'id', updated: 'updatedAt', deleted: null },
  { name: 'measurements', key: 'id', updated: 'updatedAt', deleted: 'deletedAt' },
  { name: 'goals', key: 'id', updated: 'updatedAt', deleted: 'deletedAt' },
  { name: 'plans', key: 'id', updated: 'updatedAt', deleted: 'deletedAt' },
  { name: 'sessions', key: 'id', updated: 'updatedAt', deleted: 'deletedAt' },
  { name: 'sets', key: 'id', updated: 'updatedAt', deleted: 'deletedAt' },
  { name: 'foodLogs', key: 'id', updated: 'updatedAt', deleted: 'deletedAt' },
  { name: 'customFoods', key: 'id', updated: 'updatedAt', deleted: 'deletedAt' },
  { name: 'savedMeals', key: 'id', updated: 'updatedAt', deleted: 'deletedAt' },
  { name: 'favorites', key: 'foodId', updated: 'updatedAt', deleted: 'deletedAt' },
  { name: 'nutritionPlans', key: 'id', updated: 'createdAt', deleted: null },
  { name: 'water', key: 'date', updated: 'updatedAt', deleted: null },
  { name: 'commitment', key: 'id', updated: 'updatedAt', deleted: null },
  { name: 'pauses', key: 'id', updated: 'updatedAt', deleted: null },
  { name: 'photos', key: 'id', updated: 'updatedAt', deleted: 'deletedAt' },
].map((s) => ({ ...s, table: () => (db as unknown as Record<string, Table<AnyRow, string>>)[s.name] }))

const SPEC = new Map(SPECS.map((s) => [s.name, s]))

export interface SyncMeta { lastPull: string | null; lastSyncAt: string | null; deviceId: string; photosPending?: boolean }
export interface SyncReport { pulled: number; pushed: number; conflicts: number; at: string }

export async function getMeta(): Promise<SyncMeta> {
  const m = (await db.settings.get('syncMeta'))?.value as SyncMeta | undefined
  if (m) return m
  const fresh = { lastPull: null, lastSyncAt: null, deviceId: crypto.randomUUID() }
  await db.settings.put({ key: 'syncMeta', value: fresh })
  return fresh
}
async function setMeta(m: SyncMeta) { await db.settings.put({ key: 'syncMeta', value: m }) }

/** بعد نقل بيانات إلى حساب: يُعاد رفع كل شيء مهما كان تاريخه */
export async function resetPushCursor() { await setMeta({ ...(await getMeta()), lastSyncAt: null }) }

// كل ما يغيّر حالة المزامنة يمر من هنا بالترتيب، فلا تتداخل عمليتان
let lock: Promise<unknown> = Promise.resolve()
export function exclusive<T>(fn: () => Promise<T>): Promise<T> {
  const p = lock.then(fn)
  lock = p.catch(() => null)
  return p
}

// ---------- صور التقدم: تبقى على الجهاز ما لم يوافق صاحبها على رفعها ----------
const PHOTOS_KEY = 'syncPhotos'
export async function photosAllowed(): Promise<boolean> { return (await db.settings.get(PHOTOS_KEY))?.value === true }
export function allowPhotos(): Promise<void> {
  return exclusive(async () => {
    await db.settings.put({ key: PHOTOS_KEY, value: true })
    await setMeta({ ...(await getMeta()), lastPull: null, photosPending: true })
  })
}
/** إيقاف الرفع يحذف نسخ الصور من الخادم أيضًا (تبقى على الجهاز) */
export function stopPhotos(remote: Remote): Promise<void> {
  return exclusive(async () => {
    await remote.removeTable('photos')
    await db.settings.put({ key: PHOTOS_KEY, value: false })
  })
}

let running: Promise<SyncReport> | null = null

/** مزامنة كاملة (سحب ثم دفع). استدعاءات متزامنة تنتظر نفس العملية. */
export function syncNow(remote: Remote): Promise<SyncReport> {
  running ??= exclusive(() => run(remote)).finally(() => { running = null })
  return running
}

async function run(remote: Remote): Promise<SyncReport> {
  const meta = await getMeta()
  const photos = await photosAllowed()
  const startedAt = new Date().toISOString()
  let conflicts = 0

  // 1) السحب
  const incoming = await remote.pull(meta.lastPull)
  let maxServer = meta.lastPull
  for (const r of incoming) {
    if (r.server_at && (!maxServer || r.server_at > maxServer)) maxServer = r.server_at
    const spec = SPEC.get(r.tbl)
    if (r.tbl === 'photos' && !photos) continue
    if (!spec) continue // جدول من إصدار أحدث — يُتجاهل بأمان
    const t = spec.table()
    const local = await t.get(r.id)
    if (!local) { await t.put(r.data); continue }
    const lu = String(local[spec.updated] ?? '')
    if (lu === r.updated_at) continue
    const localDirty = !meta.lastSyncAt || lu > meta.lastSyncAt
    if (!localDirty) { await t.put(r.data); continue }
    // تعارض حقيقي: الأحدث يفوز (التساوي → الخادم)
    const localWins = lu > r.updated_at
    conflicts++
    await db.conflicts.put({
      id: crypto.randomUUID(), tbl: r.tbl, recordId: r.id, kept: localWins ? 'local' : 'remote',
      keptData: localWins ? local : r.data, otherData: localWins ? r.data : local, at: startedAt, resolved: false,
    })
    if (!localWins) await t.put(r.data)
  }

  // 2) الدفع
  const out: RemoteRow[] = []
  for (const spec of SPECS) {
    if (spec.name === 'photos' && !photos) continue
    const all = spec.name === 'photos' && meta.photosPending
    const rows = await spec.table().toArray()
    for (const row of rows) {
      const u = String(row[spec.updated] ?? '')
      if (!all && meta.lastSyncAt && u <= meta.lastSyncAt) continue
      const remoteSame = incoming.find((r) => r.tbl === spec.name && r.id === String(row[spec.key]) && r.updated_at === u)
      if (remoteSame) continue // وصل للتو من الخادم
      out.push({ tbl: spec.name, id: String(row[spec.key]), data: row, updated_at: u || startedAt, deleted_at: spec.deleted ? ((row[spec.deleted] as string | null) ?? null) : null })
    }
  }
  for (let i = 0; i < out.length; i += 200) await remote.push(out.slice(i, i + 200))

  await setMeta({ ...meta, lastPull: maxServer, lastSyncAt: startedAt, photosPending: false })
  return { pulled: incoming.length, pushed: out.length, conflicts, at: startedAt }
}

export async function openConflicts() {
  return (await db.conflicts.toArray()).filter((c) => !c.resolved).sort((a, b) => b.at.localeCompare(a.at))
}

/** استعادة النسخة الأخرى من التعارض — تصبح الأحدث وتُدفع في المزامنة القادمة */
export async function restoreOther(conflictId: string) {
  const c = await db.conflicts.get(conflictId)
  if (!c) return
  const spec = SPEC.get(c.tbl)
  if (!spec) return
  const row = { ...(c.otherData as AnyRow), [spec.updated]: new Date().toISOString() }
  await spec.table().put(row)
  await db.conflicts.update(conflictId, { resolved: true })
}
export async function dismissConflict(conflictId: string) {
  await db.conflicts.update(conflictId, { resolved: true })
}

/** خادم وهمي في الذاكرة — للاختبارات فقط (يحاكي server_at وRLS لمستخدم واحد) */
export class MemoryRemote implements Remote {
  rows = new Map<string, RemoteRow>()
  private clock = 0
  async pull(since: string | null) {
    return [...this.rows.values()].filter((r) => !since || r.server_at! > since).sort((a, b) => a.server_at!.localeCompare(b.server_at!)).map((r) => structuredClone(r))
  }
  async removeTable(tbl: string) { for (const [k, r] of this.rows) if (r.tbl === tbl) this.rows.delete(k) }
  async push(rows: RemoteRow[]) {
    for (const r of rows) this.rows.set(r.tbl + '/' + r.id, { ...structuredClone(r), server_at: String(++this.clock).padStart(10, '0') })
  }
}
