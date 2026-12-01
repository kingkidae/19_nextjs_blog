// 원고 → posts 테이블 upsert SQL. posts-to-sql.mts(전체 시드)와 publish-next.mts(1편 발행)가 같이 쓴다.
import type { Draft } from "./read-posts.mts";

const q = (s: string) => `'${s.replaceAll("'", "''")}'`;

export function upsertSql(posts: Draft[]): string {
  if (posts.some((p) => !p.publishAt)) throw new Error("발행 시각이 없는 대기 원고는 SQL 로 만들 수 없습니다");
  const rows = posts.map((p) => {
    const at = `${q(p.publishAt)}::timestamptz`;
    const thumb = p.thumbnail ? q(p.thumbnail) : "null";
    return `(${q(p.slug)}, ${q(p.title)}, ${q(p.excerpt)}, ${q(p.content)}, ${thumb}, ${q(p.category)}, array[${p.tags.map(q).join(", ")}]::text[], true, ${at}, ${at})`;
  });
  return `insert into public.posts (slug, title, excerpt, content, thumbnail, category, tags, published, created_at, updated_at) values
${rows.join(",\n")}
on conflict (slug) do update set
  title = excluded.title,
  excerpt = excluded.excerpt,
  content = excluded.content,
  thumbnail = excluded.thumbnail,
  category = excluded.category,
  tags = excluded.tags,
  published = excluded.published,
  created_at = excluded.created_at;
`;
}
