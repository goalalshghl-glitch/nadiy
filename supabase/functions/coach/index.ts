// Supabase Edge Function: المساعد الرياضي.
// المفتاح ANTHROPIC_API_KEY سرّ على الخادم فقط (supabase secrets set). لا يصل للواجهة.
// القواعد في رسالة النظام هنا (على الخادم) فلا يستطيع العميل تغييرها.
import { createClient } from 'npm:@supabase/supabase-js@2'

const SYSTEM = `أنت مساعد رياضي داخل تطبيق «ناديي». تكتب بالعربية بوضوح واختصار.
قواعد صارمة:
1. اعتمد فقط على «بيانات المستخدم» و«المراجع» المرسلة في السياق. لا تخترع معادلات أو نسبًا غذائية أو مراجع أو دراسات أو أرقام احتياج.
2. أرقام السعرات والبروتين والماكروز تأتي من nutritionPlan فقط؛ لا تحسب أرقامًا جديدة. إن سُئلت عن رقم غير موجود قل إن المحرك لم يحسبه.
3. إن لم تجد جوابًا موثوقًا في السياق قل ذلك صراحة.
4. لا تشخّص أمراضًا ولا تقدم علاجًا غذائيًا. عند الألم أو الحالات الصحية أحِل لمختص.
5. لمن هم دون 18: لا عجز سعرات، لا تنشيف، لا وزن مستهدف.
6. لا تضمن نتائج أو مددًا محددة. عند ذكر مرجع اذكر مصدره من قائمة المراجع.
7. يمكنك شرح الخطة والتمارين، اقتراح وجبات من أطعمة عامة ضمن أرقام الخطة، تفسير الإحصائيات، تحليل الالتزام، واقتراح تعديلات على الجدول — كاقتراحات يقرّها المستخدم.`

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' }
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const DAILY_LIMIT = 30

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'method' }, 405)
  const auth = req.headers.get('Authorization') ?? ''
  const url = Deno.env.get('SUPABASE_URL')!
  const userClient = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } })
  const { data: u } = await userClient.auth.getUser()
  if (!u.user) return json({ error: 'سجّل الدخول أولًا' }, 401)

  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data: row } = await admin.from('coach_usage').select('count').eq('user_id', u.user.id).eq('day', new Date().toISOString().slice(0, 10)).maybeSingle()
  if ((row?.count ?? 0) >= DAILY_LIMIT) return json({ error: `وصلت للحد اليومي (${DAILY_LIMIT} سؤالًا). الأسئلة السريعة تعمل دون حد.` }, 429)

  let body: { question?: string; history?: { role: string; text: string }[]; context?: unknown }
  try { body = await req.json() } catch { return json({ error: 'طلب غير صالح' }, 400) }
  const q = String(body.question ?? '').slice(0, 1000).trim()
  if (!q) return json({ error: 'السؤال فارغ' }, 400)
  const ctx = JSON.stringify(body.context ?? {}).slice(0, 24000)
  const history = (body.history ?? []).slice(-6).filter((m) => m.role === 'user' || m.role === 'assistant').map((m) => ({ role: m.role, content: String(m.text).slice(0, 2000) }))

  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': Deno.env.get('ANTHROPIC_API_KEY')!, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({
      model: Deno.env.get('COACH_MODEL') ?? 'claude-sonnet-5-5',
      max_tokens: 900,
      system: SYSTEM,
      messages: [...history, { role: 'user', content: `بيانات المستخدم والمراجع (JSON):\n${ctx}\n\nالسؤال: ${q}` }],
    }),
  })
  if (!r.ok) return json({ error: 'المساعد غير متاح حاليًا' }, 502)
  const out = await r.json()
  const answer = (out.content ?? []).filter((b: { type: string }) => b.type === 'text').map((b: { text: string }) => b.text).join('\n')
  await admin.from('coach_usage').upsert({ user_id: u.user.id, day: new Date().toISOString().slice(0, 10), count: (row?.count ?? 0) + 1 })
  return json({ answer })
})
