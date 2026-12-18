-- ناديي NADIY — مخطط المزامنة (Local-first)
-- كل سجل محلي يُخزَّن كصف واحد: (المستخدم، الجدول، المعرّف، البيانات JSON).
-- RLS: كل مستخدم يقرأ ويكتب صفوفه فقط. لا يوجد أي مفتاح سري في الواجهة.

create table if not exists public.sync_records (
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tbl        text not null check (tbl ~ '^[a-zA-Z]{2,32}$'),
  id         text not null check (length(id) between 1 and 80),
  data       jsonb not null,
  updated_at timestamptz not null,          -- وقت التعديل على الجهاز (لحل التعارض)
  deleted_at timestamptz,                   -- حذف ناعم
  device_id  text not null default '',
  server_at  timestamptz not null default clock_timestamp(), -- مؤشر السحب
  primary key (user_id, tbl, id),
  constraint data_size check (pg_column_size(data) < 2000000)
);
create index if not exists sync_records_pull on public.sync_records (user_id, server_at);

-- server_at يُحدَّث دائمًا من الخادم (لا يثق بساعة الجهاز)
create or replace function public.touch_server_at() returns trigger language plpgsql set search_path = '' as $$
begin new.server_at := clock_timestamp(); return new; end $$;
drop trigger if exists sync_records_touch on public.sync_records;
create trigger sync_records_touch before insert or update on public.sync_records
for each row execute function public.touch_server_at();

alter table public.sync_records enable row level security;
drop policy if exists "own rows select" on public.sync_records;
drop policy if exists "own rows insert" on public.sync_records;
drop policy if exists "own rows update" on public.sync_records;
drop policy if exists "own rows delete" on public.sync_records;
create policy "own rows select" on public.sync_records for select to authenticated using ((select auth.uid()) = user_id);
create policy "own rows insert" on public.sync_records for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own rows update" on public.sync_records for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own rows delete" on public.sync_records for delete to authenticated using ((select auth.uid()) = user_id);

-- حذف الحساب وكل بياناته (يستدعيه المستخدم لنفسه فقط)
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  delete from public.sync_records where user_id = auth.uid();
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- سجل استخدام المساعد (للحد من الطلبات)
create table if not exists public.coach_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null default current_date,
  count int not null default 0,
  primary key (user_id, day)
);
alter table public.coach_usage enable row level security;
drop policy if exists "own usage" on public.coach_usage;
create policy "own usage" on public.coach_usage for select to authenticated using ((select auth.uid()) = user_id);
