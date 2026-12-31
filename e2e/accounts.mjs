// حسابان وزائر على نفس المتصفح، بخادم وهمي يفصل حسب صاحب التوكن مثل RLS.
import { chromium } from 'playwright-core'
const URL_ = 'http://localhost:4173/', REF = 'vlkxunsirnknvfyyinrs', KEY = `sb-${REF}-auth-token`
const A = { id: '11111111-1111-4111-8111-111111111111', email: 'a@test.local' }, B = { id: '22222222-2222-4222-8222-222222222222', email: 'b@test.local' }
const rows = new Map(); let clock = 0, bad = 0
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
const exp = Math.floor(Date.now() / 1000) + 36000
const token = (u) => `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: u.id, exp, role: 'authenticated' })}.c2ln`
const user = (u) => ({ ...u, aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' })
const sess = (u) => ({ access_token: token(u), refresh_token: 'r-' + u.id, token_type: 'bearer', expires_in: 36000, expires_at: exp, user: user(u) })
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] })
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }
let down = false
await ctx.route(`https://${REF}.supabase.co/**`, async (r) => {
  const q = r.request(), u = new URL(q.url())
  if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors })
  if (down) return r.abort()
  const json = (o, status = 200) => r.fulfill({ status, headers: cors, contentType: 'application/json', body: JSON.stringify(o) })
  if (u.pathname.endsWith('/logout')) return r.fulfill({ status: 204, headers: cors })
  const uid = JSON.parse(Buffer.from((q.headers().authorization ?? '').split('.')[1] ?? 'e30', 'base64url')).sub
  if (u.pathname.endsWith('/sync_records')) {
    if (!uid) return json({ message: 'no user' }, 401)
    const mine = [...rows.values()].filter((x) => x.user_id === uid)
    if (q.method() === 'GET') { const g = u.searchParams.get('server_at')?.slice(3); if (u.searchParams.get('user_id') !== 'eq.' + uid) bad++; return json(mine.filter((x) => !g || x.server_at > g)) }
    if (q.method() === 'POST') { for (const x of JSON.parse(q.postData())) { if (x.user_id !== uid) { bad++; return json({ message: 'rls' }, 403) } rows.set(uid + x.tbl + x.id, { ...x, server_at: new Date(++clock * 1000).toISOString() }) } return r.fulfill({ status: 201, headers: cors }) }
    if (q.method() === 'DELETE') { const t = u.searchParams.get('tbl').slice(3); for (const [k, x] of rows) if (x.user_id === uid && x.tbl === t) rows.delete(k); return r.fulfill({ status: 204, headers: cors }) }
  }
  if (u.pathname.endsWith('/delete_my_account')) { for (const [k, x] of rows) if (x.user_id === uid) rows.delete(k); return r.fulfill({ status: 204, headers: cors }) }
  return json({}, 404)
})
const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message))
const ok = (c, m) => { if (!c) throw new Error('FAIL: ' + m); console.log('✓', m) }
const login = async (u) => { await p.evaluate(([k, s]) => localStorage.setItem(k, s), [KEY, JSON.stringify(sess(u))]); await p.goto(URL_); await p.reload() }
const dbs = () => p.evaluate(async () => (await indexedDB.databases()).map((d) => d.name).sort())
const body = () => p.locator('body').innerText()
async function onboard(name, w) {
  await p.getByText('خلنا نتعرف عليك').waitFor()
  const i = p.locator('input'); await i.nth(0).fill(name); await i.nth(1).fill('10'); await i.nth(2).fill('6'); await i.nth(3).fill('2000')
  await p.getByRole('button', { name: 'ذكر' }).click(); await i.nth(4).fill('176'); await i.nth(5).fill(String(w))
  await p.getByRole('button', { name: 'التالي' }).click(); await p.getByRole('button', { name: 'التالي' }).click()
  await p.getByRole('button', { name: 'بناء العضلات' }).click(); await p.getByRole('button', { name: 'ابدأ' }).click(); await p.getByText('هدفك الحالي').waitFor()
}
const settings = async () => { await p.goto(URL_ + '#/settings'); await p.getByText('الحساب والمزامنة').waitFor() }
const signOut = async (btn) => { await settings(); await p.getByRole('button', { name: 'تسجيل الخروج' }).click(); await p.getByRole('button', { name: btn }).click(); await p.getByText('عندي حساب').waitFor() }
const WIPE = 'اخرج وامسح بياناتي من هذا الجهاز', HIDE = 'اخرج وخلها مخفية على الجهاز'

await p.goto(URL_); await onboard('زائر-سري', 60)
await login(A); await p.getByText('فيه بيانات على هذا الجهاز').waitFor(); ok(!(await body()).includes('زائر-سري'), 'A يُسأل عن بيانات الزائر بدون عرضها')
await p.getByRole('button', { name: 'مو لي، ابدأ من جديد' }).click(); await onboard('أحمد-سري', 80)
await settings(); ok((await body()).includes('a@test.local'), 'الإعدادات تعرض حساب A')
await p.getByRole('button', { name: 'مزامنة الآن' }).click(); await p.waitForTimeout(500); ok([...rows.values()].some((x) => x.user_id === A.id), 'A تزامن')
await p.screenshot({ path: 'shots/acc-settings.png', fullPage: true })
await login(B); await p.getByRole('button', { name: 'مو لي، ابدأ من جديد' }).click(); await p.getByText('خلنا نتعرف عليك').waitFor(); ok(!/أحمد-سري|زائر-سري/.test(await body()), 'B لا يرى A ولا الزائر')
await onboard('بدر-سري', 95); await p.goto(URL_ + '#/profile'); await p.getByText('سجل القياسات').waitFor(); ok(!/أحمد-سري|زائر-سري|80 /.test(await body()), 'ملف B فيه بياناته فقط')
await signOut(WIPE).catch(async (e) => { if (!/زائر|هدفك/.test(await body())) throw e })
await p.waitForTimeout(500); ok(!(await dbs()).includes('nadiy-u-' + B.id), 'خروج B مسح نسخته من الجهاز'); ok((await dbs()).includes('nadiy-u-' + A.id), 'وبقيت مساحة A')
await p.goto(URL_ + '#/profile'); await p.getByText('زائر-سري').first().waitFor(); ok(!/أحمد-سري|بدر-سري/.test(await body()), 'بعد الخروج يرجع الزائر لبياناته فقط')
await login(B); await p.getByText('هدفك الحالي').waitFor(); await p.goto(URL_ + '#/profile'); await p.getByText('بدر-سري').first().waitFor(); ok(true, 'B رجع ورجعت بياناته من حسابه')
await login(A); down = true; await p.reload(); await p.getByText('هدفك الحالي').waitFor(); ok(true, 'A يفتح والخادم مقطوع')
await settings(); await p.getByRole('button', { name: 'تسجيل الخروج' }).click(); await p.getByRole('button', { name: WIPE }).click(); await p.getByText('فما مسحنا شي').first().waitFor(); ok((await dbs()).includes('nadiy-u-' + A.id), 'لا يُمسح شيء إذا فشلت المزامنة')
await p.screenshot({ path: 'shots/acc-out.png' })
await p.getByRole('button', { name: HIDE }).click(); await p.waitForTimeout(1500); await p.goto(URL_ + '#/profile'); await p.getByText('زائر-سري').first().waitFor(); ok(await p.evaluate((k) => !localStorage.getItem(k), KEY), 'خروج بدون إنترنت يحذف الجلسة'); down = false
// تبديل الحساب من تبويب آخر والصفحة مفتوحة
await login(A); await p.getByText('هدفك الحالي').waitFor(); const p2 = await ctx.newPage(); await p2.goto(URL_); await p2.getByText('هدفك الحالي').waitFor()
await p2.goto(URL_ + '#/settings'); await p2.getByRole('button', { name: 'تسجيل الخروج' }).click(); await p2.getByRole('button', { name: HIDE }).click(); await p.waitForTimeout(2000); await p.goto(URL_ + '#/profile'); await p.getByText('زائر-سري').first().waitFor(); ok(true, 'الخروج من تبويب يخرج الثاني'); await p2.close()
// حذف الحساب
await login(A); await settings(); await p.getByRole('button', { name: 'حذف حسابي' }).click(); await p.getByRole('button', { name: 'حذف الحساب نهائيًا' }).click(); await p.waitForTimeout(2000)
ok(![...rows.values()].some((x) => x.user_id === A.id) && !(await dbs()).includes('nadiy-u-' + A.id), 'حذف A يمسحه من الخادم والجهاز'); ok([...rows.values()].some((x) => x.user_id === B.id), 'وبيانات B سليمة')
// نقل بيانات الزائر لحساب جديد
await login(A); await p.getByRole('button', { name: 'انقلها لحسابي' }).click(); await p.getByText('هدفك الحالي').waitFor(); await p.waitForTimeout(500); ok([...rows.values()].some((x) => x.user_id === A.id && x.tbl === 'profile'), 'بيانات الزائر انتقلت لحسابه')
await signOut(HIDE); ok((await body()).includes('خلنا نتعرف عليك'), 'ولم يبق للزائر منها شيء')
ok(bad === 0, 'لا يوجد أي طلب باسم حساب غير صاحبه'); ok(!errs.length, 'بلا أخطاء ' + errs.join('|'))
await b.close()
