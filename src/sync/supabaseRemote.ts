// تنفيذ Remote على Supabase (جدول sync_records محمي بـ RLS).
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Remote, RemoteRow } from './sync'

export class SupabaseRemote implements Remote {
  private sb: SupabaseClient
  private deviceId: string
  constructor(sb: SupabaseClient, deviceId: string) { this.sb = sb; this.deviceId = deviceId }

  async pull(since: string | null): Promise<RemoteRow[]> {
    const out: RemoteRow[] = []
    let cursor = since
    for (;;) {
      let q = this.sb.from('sync_records').select('tbl,id,data,updated_at,deleted_at,server_at').order('server_at').limit(500)
      if (cursor) q = q.gt('server_at', cursor)
      const { data, error } = await q
      if (error) throw new Error('تعذّر السحب من الخادم: ' + error.message)
      out.push(...(data as RemoteRow[]))
      if (!data || data.length < 500) break
      cursor = (data.at(-1) as RemoteRow).server_at!
    }
    return out
  }

  async push(rows: RemoteRow[]): Promise<void> {
    if (!rows.length) return
    const { error } = await this.sb.from('sync_records').upsert(
      rows.map((r) => ({ tbl: r.tbl, id: r.id, data: r.data, updated_at: r.updated_at, deleted_at: r.deleted_at, device_id: this.deviceId })),
      { onConflict: 'user_id,tbl,id' },
    )
    if (error) throw new Error('تعذّر الرفع إلى الخادم: ' + error.message)
  }
}
