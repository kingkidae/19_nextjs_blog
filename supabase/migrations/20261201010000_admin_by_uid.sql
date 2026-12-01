-- 관리자 판별을 이메일 문자열 대신 바뀌지 않는 사용자 ID(uid)로 한다.
-- 이메일만 비교하면, 관리자 계정이 지워지거나 인증 설정이 느슨할 때 같은 이메일로 가입한 사람이 관리자가 될 수 있다.
-- 관리자: kidae1113@gmail.com (Supabase Auth 사용자). 관리자를 바꾸려면 새 마이그레이션에서 이 uid 를 바꾼다.
create or replace function public.is_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(auth.uid() = '1b60f03b-3db2-4538-8fa1-f6660483ad15'::uuid, false);
$$;
