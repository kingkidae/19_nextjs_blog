-- Supabase 대시보드 > SQL Editor 에서 한 번 실행한다.
-- 실행 전 아래 'admin@example.com' 을 .env 의 ADMIN_EMAIL 과 같은 값으로 바꿀 것.

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  excerpt text not null default '',
  content text not null default '',
  thumbnail text,
  category text not null,
  tags text[] not null default '{}',
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists posts_published_created_idx on public.posts (published, created_at desc);
create index if not exists posts_category_idx on public.posts (category);

-- 바뀌기 전 slug → 글. 옛 주소로 들어오면 새 주소로 영구 리다이렉트한다.
create table if not exists public.slug_redirects (
  old_slug text primary key,
  post_id uuid not null references public.posts (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- updated_at 자동 갱신 + slug 변경 이력 자동 기록
create or replace function public.posts_before_write()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'UPDATE' then
    new.updated_at := now();
    if new.slug <> old.slug then
      insert into public.slug_redirects (old_slug, post_id)
      values (old.slug, new.id)
      on conflict (old_slug) do update set post_id = excluded.post_id;
    end if;
  end if;
  -- 새 slug가 예전에 리다이렉트로 쓰이던 주소면 리다이렉트를 지워 이 글이 차지하게 한다
  delete from public.slug_redirects where old_slug = new.slug;
  return new;
end;
$$;

drop trigger if exists posts_before_write on public.posts;
create trigger posts_before_write
before insert or update on public.posts
for each row execute function public.posts_before_write();

-- RLS: 익명 사용자는 공개 글만 읽기, 관리자 이메일만 쓰기
alter table public.posts enable row level security;
alter table public.slug_redirects enable row level security;

-- 예약 발행: created_at 이 미래인 공개 글은 그 시각이 될 때까지 숨긴다 (WordPress 예약 발행과 같은 방식)
drop policy if exists "public read published" on public.posts;
create policy "public read published" on public.posts
  for select using (published = true and created_at <= now());

drop policy if exists "admin all posts" on public.posts;
create policy "admin all posts" on public.posts
  for all to authenticated
  using ((auth.jwt() ->> 'email') = 'kidae1113@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'kidae1113@gmail.com');

drop policy if exists "public read redirects" on public.slug_redirects;
create policy "public read redirects" on public.slug_redirects
  for select using (true);

drop policy if exists "admin all redirects" on public.slug_redirects;
create policy "admin all redirects" on public.slug_redirects
  for all to authenticated
  using ((auth.jwt() ->> 'email') = 'kidae1113@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'kidae1113@gmail.com');
