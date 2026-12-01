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
// publish_at: TBD                           ← 발행 대기열. GitHub Actions 가 12시간마다 번호 순으로 1편씩 발행하며 시각을 채운다
//             (2026-12-02T09:00:00+09:00 처럼 직접 시각을 적으면 그 시각에 공개되는 예약 발행)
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
  publishAt: string; // 대기 원고(TBD)는 ""
  content: string;
};

const root = new URL("../", import.meta.url);
const dir = new URL("content/posts/", root);
const REQUIRED = ["title", "slug", "category", "excerpt", "publish_at"] as const;
// /images/... 같은 로컬 이미지가 public/ 에 실제로 있는지
const missingLocal = (url: string) => url.startsWith("/") && !existsSync(new URL(`public${decodeURI(url)}`, root));

// 줄마다 ** 를 짝지어 닫는 쪽(2, 4, … 번째)만 검사한다
export function findBrokenBold(markdown: string): string | null {
  for (const line of markdown.split("\n")) {
    const marks = [...line.matchAll(/\*\*/g)].map((m) => m.index!);
    for (let i = 1; i < marks.length; i += 2) {
      const before = line[marks[i] - 1] ?? "";
      const after = line[marks[i] + 2] ?? "";
      if (/[\p{P}\p{S}]/u.test(before) && /[\p{L}\p{N}]/u.test(after)) return line.slice(Math.max(0, marks[i] - 12), marks[i] + 4);
    }
  }
  return null;
}

export function readPosts({ checkThumbnail = true } = {}): Draft[] {
  const posts = readAll(checkThumbnail);
  // 본문의 /blog/slug 링크: 있는 글이어야 하고, 이 글보다 먼저 발행돼야 한다 (아니면 발행 전까지 404)
  // 발행 순서: 시각이 정해진 글(시각순) → 대기 원고(파일 번호순, 모든 예약 글보다 뒤)
  const bySlug = new Map(posts.map((p) => [p.slug, p]));
  const time = (p: Draft) => (p.publishAt ? Date.parse(p.publishAt) : Number.MAX_SAFE_INTEGER - 1e6 + posts.indexOf(p));
  for (const p of posts) {
    for (const [, target] of p.content.matchAll(/\]\(\/blog\/([^)\s#]+)\)/g)) {
      const t = bySlug.get(decodeURIComponent(target));
      if (!t) throw new Error(`${p.file}: 없는 글로 가는 링크: /blog/${target}`);
      if (time(t) > time(p)) throw new Error(`${p.file}: 이 글보다 늦게 발행되는 글로 가는 링크: ${t.file} (${t.publishAt || "대기열"})`);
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
      const queued = meta.publish_at === "TBD";
      if (!queued && Number.isNaN(Date.parse(meta.publish_at))) throw new Error(`${file}: publish_at 은 TBD 또는 날짜여야 합니다`);

      const content = m[2].trim();
      if (/^# /m.test(content)) throw new Error(`${file}: 본문에 # (h1) 을 쓰지 마세요. ## 부터 시작합니다`);
      if (imagesWithoutAlt(content).length) throw new Error(`${file}: alt 없는 이미지가 있습니다`);
      // Markdown 규칙상 닫는 ** 앞이 문장부호·기호이고 바로 뒤에 글자가 오면(예: ")**를", "%**를") 굵게가 풀린다
      const brokenBold = findBrokenBold(content);
      if (brokenBold) throw new Error(`${file}: 굵게가 깨지는 표기 "${brokenBold}". 문장부호를 ** 밖으로 옮기세요`);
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
        publishAt: queued ? "" : meta.publish_at,
        content,
      };
    });
}
