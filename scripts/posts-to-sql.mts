// content/posts/*.md 원고를 Supabase SQL Editor 에 붙여 넣을 insert 문으로 바꾼다. DB 키가 필요 없다.
// 사용: node scripts/posts-to-sql.mts > supabase/seed-posts.sql
//
// 원고 형식:
// ---
// title: 제목
// slug: 한글-slug
// category: 카테고리
// tags: 태그1, 태그2
// excerpt: 검색 결과에 나올 요약
// publish_at: 2026-12-02T09:00:00+09:00   ← 이 시각 전에는 사이트에 보이지 않음 (예약 발행)
// ---
// 본문 Markdown (## 소제목, ### 하위 소제목)
import { readdirSync, readFileSync } from "node:fs";
import { imagesWithoutAlt, toSlug } from "../lib/slug.ts";

const dir = new URL("../content/posts/", import.meta.url);
const REQUIRED = ["title", "slug", "category", "excerpt", "publish_at"] as const;
const q = (s: string) => `'${s.replaceAll("'", "''")}'`;

const rows = readdirSync(dir)
  .filter((f) => f.endsWith(".md"))
  .sort()
  .map((file) => {
    const raw = readFileSync(new URL(file, dir), "utf8").replace(/\r\n/g, "\n");
    const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    if (!m) throw new Error(`${file}: --- 로 감싼 머리말이 없습니다`);
    const meta = Object.fromEntries(
      m[1].split("\n").filter(Boolean).map((line) => {
        const i = line.indexOf(":");
        return [line.slice(0, i).trim(), line.slice(i + 1).trim()];
      }),
    );
    for (const k of REQUIRED) if (!meta[k]) throw new Error(`${file}: ${k} 가 비어 있습니다`);
    if (toSlug(meta.slug) !== meta.slug) throw new Error(`${file}: slug 형식 오류. 이렇게 쓰세요: ${toSlug(meta.slug)}`);
    if (Number.isNaN(Date.parse(meta.publish_at))) throw new Error(`${file}: publish_at 날짜 형식 오류`);
    const content = m[2].trim();
    if (/^# /m.test(content)) throw new Error(`${file}: 본문에 # (h1) 을 쓰지 마세요. ## 부터 시작합니다`);
    if (imagesWithoutAlt(content).length) throw new Error(`${file}: alt 없는 이미지가 있습니다`);

    const tags = (meta.tags ?? "").split(",").map((t: string) => t.trim()).filter(Boolean);
    const at = `${q(meta.publish_at)}::timestamptz`;
    return `(${q(meta.slug)}, ${q(meta.title)}, ${q(meta.excerpt)}, ${q(content)}, ${q(meta.category)}, array[${tags.map(q).join(", ")}]::text[], true, ${at}, ${at})`;
  });

console.log(`-- 자동 생성 파일: node scripts/posts-to-sql.mts > supabase/seed-posts.sql
-- Supabase 대시보드 > SQL Editor 에 붙여 넣고 실행한다.
-- 이미 있는 slug 는 건너뛴다 (관리자 화면에서 고친 내용을 덮어쓰지 않음).
insert into public.posts (slug, title, excerpt, content, category, tags, published, created_at, updated_at) values
${rows.join(",\n")}
on conflict (slug) do nothing;`);
