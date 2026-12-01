-- GitHub Actions 자동 발행(scripts/upsert-rest.mts)이 서비스 키로 REST upsert 할 수 있도록 권한 부여
grant usage on schema public to service_role;
grant select, insert, update on public.posts to service_role;
