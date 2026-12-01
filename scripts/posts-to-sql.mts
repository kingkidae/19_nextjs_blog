// content/posts/*.md 원고를 upsert SQL 로 바꾼다. 적용: supabase db query --remote --yes --file supabase/seed-posts.sql
// (db push --include-seed 는 이미 넣은 시드가 바뀌어도 다시 실행하지 않으므로 글 반영에는 쓰지 않는다)
// 사용: node scripts/posts-to-sql.mts > supabase/seed-posts.sql
// 원고 형식은 scripts/read-posts.mts 참고.
import { readPosts } from "./read-posts.mts";

const q = (s: string) => `'${s.replaceAll("'", "''")}'`;

const rows = readPosts().map((p) => {
  const at = `${q(p.publishAt)}::timestamptz`;
  const thumb = p.thumbnail ? q(p.thumbnail) : "null";
  return `(${q(p.slug)}, ${q(p.title)}, ${q(p.excerpt)}, ${q(p.content)}, ${thumb}, ${q(p.category)}, array[${p.tags.map(q).join(", ")}]::text[], true, ${at}, ${at})`;
});

console.log(`-- 자동 생성 파일: node scripts/posts-to-sql.mts > supabase/seed-posts.sql
-- 적용: supabase db query --remote --yes --file supabase/seed-posts.sql   여러 번 실행해도 안전하다.
-- 같은 slug 가 있으면 원고 내용으로 덮어쓴다. 연재 글은 관리자 화면이 아니라 content/posts/*.md 에서 고칠 것.
insert into public.posts (slug, title, excerpt, content, thumbnail, category, tags, published, created_at, updated_at) values
${rows.join(",\n")}
on conflict (slug) do update set
  title = excluded.title,
  excerpt = excluded.excerpt,
  content = excluded.content,
  thumbnail = excluded.thumbnail,
  category = excluded.category,
  tags = excluded.tags,
  published = excluded.published,
  created_at = excluded.created_at;`);
