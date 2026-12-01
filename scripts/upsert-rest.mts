// 원고 1편(env SLUG)을 Supabase REST API 로 posts 테이블에 upsert 한다. (GitHub Actions 발행 단계)
// DB 비밀번호 없이 SUPABASE_URL + SUPABASE_SECRET_KEY(서비스 키, RLS 우회)로 쓴다.
// 사용: SLUG=... SUPABASE_URL=... SUPABASE_SECRET_KEY=... node scripts/upsert-rest.mts
import { readPosts } from "./read-posts.mts";

const { SLUG, SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
if (!SLUG || !SUPABASE_URL || !SUPABASE_SECRET_KEY) throw new Error("SLUG, SUPABASE_URL, SUPABASE_SECRET_KEY 가 필요합니다");

const p = readPosts().find((d) => d.slug === SLUG);
if (!p?.publishAt) throw new Error(`발행할 원고가 없습니다: ${SLUG}`);

const res = await fetch(`${SUPABASE_URL.replace(/\/$/, "")}/rest/v1/posts?on_conflict=slug`, {
  method: "POST",
  headers: {
    apikey: SUPABASE_SECRET_KEY,
    Authorization: `Bearer ${SUPABASE_SECRET_KEY}`,
    "Content-Type": "application/json",
    Prefer: "resolution=merge-duplicates,return=minimal",
  },
  body: JSON.stringify({
    slug: p.slug,
    title: p.title,
    excerpt: p.excerpt,
    content: p.content,
    thumbnail: p.thumbnail || null,
    category: p.category,
    tags: p.tags,
    published: true,
    created_at: p.publishAt,
    updated_at: p.publishAt,
  }),
});
if (!res.ok) throw new Error(`DB 저장 실패 ${res.status}: ${await res.text()}`);
console.log(`DB 저장: ${p.slug}`);
