\set ON_ERROR_STOP 1
create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create role authenticated; create role anon;
grant usage on schema public, auth to authenticated, anon;
\i supabase/migrations/001_init.sql
grant select, insert, update, delete on public.sync_records to authenticated;
insert into auth.users values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
insert into sync_records (tbl, id, data, updated_at) values ('measurements', 'm1', '{"w":80}', now());
insert into sync_records (tbl, id, data, updated_at) values ('measurements', 'm1', '{"w":81}', now()) on conflict (user_id, tbl, id) do update set data = excluded.data;
select 'A sees own' as t, count(*) from sync_records;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
select 'B sees A rows (expect 0)' as t, count(*) from sync_records;
update sync_records set data='{"hack":1}' where id='m1';
select 'B update affected none; A data' as t;
do $$ begin
  begin insert into sync_records (user_id, tbl, id, data, updated_at) values ('11111111-1111-1111-1111-111111111111','x','y','{}', now()); raise notice 'FAIL: B wrote as A';
  exception when others then raise notice 'OK: B cannot write as A (%)', sqlerrm; end;
  begin insert into sync_records (tbl, id, data, updated_at) values ('bad tbl!','y','{}', now()); raise notice 'FAIL: bad tbl accepted';
  exception when others then raise notice 'OK: invalid table name rejected'; end;
end $$;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select 'A data still' as t, data from sync_records where id='m1';
select delete_my_account();
reset role;
select 'after delete: rows' as t, count(*) from sync_records; select 'users left' as t, count(*) from auth.users;
set role anon;
do $$ begin perform public.delete_my_account(); raise notice 'FAIL anon'; exception when others then raise notice 'OK: anon cannot call delete (%)', sqlerrm; end $$;
