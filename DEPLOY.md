# نشر ناديي NADIY — خطوة بخطوة

التطبيق يعمل كاملًا بدون خادم (البيانات على الجهاز). الخادم مطلوب فقط لـ: تسجيل Google، المزامنة بين الأجهزة، والمساعد الذكي.

## 1) الواجهة (GitHub Pages أو أي استضافة ملفات ثابتة)
```bash
npm ci
npm test            # 141 اختبار
npm run build       # الناتج في dist/
npx vite preview --port 4173 & npm run e2e && npm run a11y
```
ارفع مجلد `dist/` إلى GitHub Pages (أو Netlify/Vercel). المسارات نسبية (`base: './'`) والتوجيه بالـ hash، فلا يحتاج إعداد خادم.

## 2) Supabase
> حسابك المجاني يسمح بمشروعين نشطين، وعندك مشروعان حاليًا (homework و dafter-alwajibat). اختر أحد الحلول:
> - أوقف (Pause) مشروعًا لا تستخدمه ثم أنشئ مشروع `nadiy`، أو
> - ترقية الخطة، أو
> - (غير مفضّل) استخدام مشروع موجود: الجداول هنا منفصلة (`sync_records`, `coach_usage`) لكن حسابات المستخدمين ستكون مشتركة.

1. SQL Editor ← شغّل `supabase/migrations/001_init.sql`.
2. (اختياري) تحقق من RLS محليًا: `npm run test:rls` على Postgres تجريبي.
3. Settings ← API: انسخ Project URL و anon/publishable key إلى `.env`:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=...
   ```
   ⚠️ لا تضع `service_role` في الواجهة أبدًا.

## 3) تسجيل Google
1. Google Cloud Console ← APIs & Services ← Credentials ← Create OAuth client ID (Web).
2. Authorized redirect URI: `https://xxxx.supabase.co/auth/v1/callback`.
3. Supabase ← Authentication ← Providers ← Google: الصق Client ID و Secret.
4. Supabase ← Authentication ← URL Configuration: أضف رابط موقعك (مثل `https://USER.github.io/nadiy/`) في Site URL و Redirect URLs.

## 4) المساعد الذكي (Edge Function)
```bash
supabase functions deploy coach --project-ref xxxx
supabase secrets set ANTHROPIC_API_KEY=sk-ant-... --project-ref xxxx
# اختياري: supabase secrets set COACH_MODEL=claude-sonnet-5-5
```
- المفتاح سرّ على الخادم فقط. الحد اليومي 30 سؤالًا لكل مستخدم (`DAILY_LIMIT`).
- قواعد المساعد (عدم اختراع أرقام/مراجع) في رسالة النظام على الخادم، والواجهة تُعلّم أي رقم غير موجود في بيانات المستخدم.

## 5) قبل النشر التجاري
- [ ] استبدال جداول WHO 5–19 (`src/engine/who-bmi-lms.ts`) بملفات WHO الرسمية مباشرة (مصدرها الحالي حزمة GPL، والقيم متحقق منها).
- [ ] إضافة إسناد بيانات الأطعمة في صفحة «حول»: USDA FoodData Central + TempoLife (CC-BY-4.0) + Open Food Facts (ODbL).
- [ ] فيديوهات/صور أداء التمارين مرخصة أو مصورة أصليًا.
- [ ] سياسة خصوصية (البيانات الصحية حساسة) وشروط الاستخدام.
- [ ] للمتاجر: تغليف PWA عبر Capacitor بنفس الكود.
