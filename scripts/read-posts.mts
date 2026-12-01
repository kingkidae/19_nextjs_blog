// content/posts/*.md 원고를 읽고 검사한다. posts-to-sql.mts, make-thumbnails.mts 가 함께 쓴다.
//
// 원고 형식:
// ---
// title: 제목
// slug: 한글-slug
// category: 카테고리
// tags: 태그1, 태그2
// excerpt: 검색 결과에 나올 요약
// thumbnail: /images/posts/001/thumb.png   ← node scripts/make-thumbnails.mts 가 만든다
// publish_at: 2026-12-02T09:00:00+09:00     ← 이 시각 전에는 사이트에 보이지 않음 (예약 발행)
// ---
// 본문 Markdown (## 소제목, ### 하위 소제목, ![이미지 설명](/images/posts/001/그림.svg))
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { isCategory } from "../lib/site.ts";
import { imagesWithoutAlt, imageUrls, toSlug } from "../lib/slug.ts";

export type Draft = {
  file: string;
  no: string; // 파일명 앞 번호 (001)
  title: string;
  slug: string;
  category: string;
  tags: string[];
  excerpt: string;
  thumbnail: string;
  publishAt: string;
  content: string;
};

const root = new URL("../", import.meta.url);
const dir = new URL("content/posts/", root);
const REQUIRED = ["title", "slug", "category", "excerpt", "publish_at"] as const;
// /images/... 같은 로컬 이미지가 public/ 에 실제로 있는지
const missingLocal = (url: string) => url.startsWith("/") && !existsSync(new URL(`public${decodeURI(url)}`, root));

export function readPosts({ checkThumbnail = true } = {}): Draft[] {
  const posts = readAll(checkThumbnail);
  // 본문의 /blog/slug 링크: 있는 글이어야 하고, 이 글보다 먼저 발행돼야 한다 (아니면 발행 전까지 404)
  const bySlug = new Map(posts.map((p) => [p.slug, p]));
  const time = (p: Draft) => Date.parse(p.publishAt);
  for (const p of posts) {
    for (const [, target] of p.content.matchAll(/\]\(\/blog\/([^)\s#]+)\)/g)) {
      const t = bySlug.get(decodeURIComponent(target));
      if (!t) throw new Error(`${p.file}: 없는 글로 가는 링크: /blog/${target}`);
      if (time(t) > time(p)) throw new Error(`${p.file}: 아직 발행 전인 글로 가는 링크: ${t.file} (${t.publishAt})`);
    }
  }
  if (new Set(posts.map((p) => p.slug)).size !== posts.length) throw new Error("slug 가 겹치는 원고가 있습니다");
  return posts;
}

function readAll(checkThumbnail: boolean): Draft[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .sort()
    .map((file) => {
      const raw = readFileSync(new URL(file, dir), "utf8").replace(/\r\n/g, "\n");
      const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
      if (!m) throw new Error(`${file}: --- 로 감싼 머리말이 없습니다`);
      const meta: Record<string, string> = Object.fromEntries(
        m[1].split("\n").filter(Boolean).map((line) => {
          const i = line.indexOf(":");
          return [line.slice(0, i).trim(), line.slice(i + 1).trim()];
        }),
      );
      for (const k of REQUIRED) if (!meta[k]) throw new Error(`${file}: ${k} 가 비어 있습니다`);
      if (!isCategory(meta.category)) throw new Error(`${file}: lib/site.ts CATEGORIES 에 없는 카테고리: ${meta.category}`);
      if (toSlug(meta.slug) !== meta.slug) throw new Error(`${file}: slug 형식 오류. 이렇게 쓰세요: ${toSlug(meta.slug)}`);
      if (Number.isNaN(Date.parse(meta.publish_at))) throw new Error(`${file}: publish_at 날짜 형식 오류`);

      const content = m[2].trim();
      if (/^# /m.test(content)) throw new Error(`${file}: 본문에 # (h1) 을 쓰지 마세요. ## 부터 시작합니다`);
      if (imagesWithoutAlt(content).length) throw new Error(`${file}: alt 없는 이미지가 있습니다`);
      // Markdown 규칙상 ")**를", '"**로' 처럼 문장부호 뒤 ** 바로 다음에 글자가 오면 굵게가 풀린다
      const brokenBold = content.match(/[^\s*][)"'」』\]]\*\*[가-힣A-Za-z0-9]/);
      if (brokenBold) throw new Error(`${file}: 굵게가 깨지는 표기 "${brokenBold[0]}". 문장부호를 ** 밖으로 옮기세요`);
      const missing = imageUrls(content).filter(missingLocal);
      if (missing.length) throw new Error(`${file}: public/ 에 없는 이미지: ${missing.join(", ")}`);
      const thumbnail = meta.thumbnail ?? "";
      if (checkThumbnail && thumbnail && missingLocal(thumbnail))
        throw new Error(`${file}: 썸네일 파일이 없습니다. node scripts/make-thumbnails.mts 를 먼저 실행하세요`);

      return {
        file,
        no: file.match(/^(\d+)/)?.[1] ?? "",
        title: meta.title,
        slug: meta.slug,
        category: meta.category,
        tags: (meta.tags ?? "").split(",").map((t) => t.trim()).filter(Boolean),
        excerpt: meta.excerpt,
        thumbnail,
        publishAt: meta.publish_at,
        content,
      };
    });
}
