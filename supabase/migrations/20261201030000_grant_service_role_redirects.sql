-- posts 트리거(posts_before_write)가 slug_redirects 를 읽고/쓰고/지우므로 service_role 에도 같은 권한을 준다
grant select, insert, update, delete on public.posts, public.slug_redirects to service_role;
