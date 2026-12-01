// EXAONE 으로 글 1편을 쓰고, Unsplash(없으면 Pixabay)에서 섹션별 사진을 붙여 원고(content/posts/NNN-slug.md)로 저장한다.
// GitHub Actions(.github/workflows/publish-post.yml)가 12시간마다 실행한다. DB 반영과 커밋은 워크플로가 한다.
//
// 사용: node --env-file=.env scripts/generate-post.mts [--dry-run]
//   --dry-run: 글과 사진 검색만 하고 파일·다운로드 집계·DB 를 건드리지 않는다 (결과 원고를 화면에 출력)
// 환경변수: EXAONE_API_KEY(필수), UNSPLASH_ACCESS_KEY / PIXABAY_API_KEY(둘 중 하나 이상)
//           EXAONE_MODEL(기본 k-exaone_v2.5), EXAONE_REASONING_EFFORT(low|high|max, 기본 low), CATEGORY(카테고리 강제 지정)
//
// 글 구성: 서론(사진·주제·글) / 본론 소주제 3개(사진·제목·글) / 결론(사진·제목·글), 글은 각 200~300자(공백 포함).
import { appendFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CATEGORIES } from "../lib/site.ts";
import { toSlug } from "../lib/slug.ts";
import { readPosts } from "./read-posts.mts";
import { upsertSql } from "./upsert-sql.mts";

const DRY = process.argv.includes("--dry-run");
const need = (k: string) => process.env[k]?.trim() ?? "";
const EXAONE_KEY = need("EXAONE_API_KEY");
const UNSPLASH_KEY = need("UNSPLASH_ACCESS_KEY");
const PIXABAY_KEY = need("PIXABAY_API_KEY");
if (!EXAONE_KEY) throw new Error("EXAONE_API_KEY 가 없습니다");
if (!UNSPLASH_KEY && !PIXABAY_KEY) throw new Error("UNSPLASH_ACCESS_KEY 또는 PIXABAY_API_KEY 가 필요합니다");
const MODEL = need("EXAONE_MODEL") || "k-exaone_v2.5";
const EFFORT = need("EXAONE_REASONING_EFFORT") || "low";
const UTM = "utm_source=easy_writing_blog&utm_medium=referral"; // Unsplash 작가 표기 링크에 붙이는 앱 식별자
const MIN = 200;
const MAX = 300;
const TARGET = "230~270"; // 모델은 글자 수를 정확히 세지 못해 상한을 넘기기 쉬우므로 가운데를 목표로 안내
const ROUNDS = 6;

const root = new URL("../", import.meta.url);
const postsDir = new URL("content/posts/", root);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const output = (key: string, value: string) => {
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${key}=${value}\n`);
};

// ── 1. 이번 카테고리와 기존 제목 ─────────────────────────────────────────────
const posts = readPosts();
const allText = readdirSync(postsDir).map((f) => readFileSync(new URL(f, postsDir), "utf8")).join("\n");
const lastCategory = posts
  .filter((p) => p.publishAt)
  .sort((a, b) => Date.parse(a.publishAt) - Date.parse(b.publishAt))
  .at(-1)?.category;
const category =
  CATEGORIES.find((c) => c.name === need("CATEGORY")) ??
  CATEGORIES[(CATEGORIES.findIndex((c) => c.name === lastCategory) + 1) % CATEGORIES.length];
const existingTitles = posts.filter((p) => p.category === category.name).map((p) => p.title);

// ── 2. EXAONE 로 글 쓰기 ────────────────────────────────────────────────────
type Section = { title?: string; text: string; image_query: string };
type Generated = {
  title: string;
  slug: string;
  excerpt: string;
  tags: string[];
  topic: string;
  topic_keyword: string;
  intro: Section;
  body: Section[];
  conclusion: Section;
};

const SYSTEM = `당신은 블로그 "쉽게 쓰는 글쓰기"의 필자입니다. 30대 중반 여성이고, 신문사와 잡지에서 10년 넘게 기자로 일하며 매일 마감에 맞춰 글을 써 왔습니다. 지금은 글쓰기가 어려운 사람들에게 쉽게 쓰는 요령을 알려 주는 글을 씁니다.

문체:
- 옆자리 후배에게 설명하듯 친근한 해요체로 씁니다. 대중이 일상에서 쓰는 쉬운 말을 고르고, 한자어·전문용어는 꼭 필요할 때만 씁니다.
- 문장은 짧게. 한 문장에 한 가지 생각만 담습니다.
- 기자로 일한 경험에서 우러난 관점(마감, 취재, 퇴고, 독자 반응)을 자연스럽게 녹이되, 특정 매체명·실존 인물·구체적인 사건을 지어내지 않습니다.
- 통계, 연구 결과, 인용문, 수치를 지어내지 않습니다. 확실하지 않은 사실은 쓰지 않습니다.

AI가 쓴 티가 나는 표현을 쓰지 마세요: "결론적으로", "요약하자면", "알아보겠습니다", "살펴보겠습니다", "알아볼까요", "살펴볼까요", "다양한", "마무리하며", "이 글에서는", "첫째/둘째/셋째", 이모지, 느낌표 남발, 같은 어미의 반복, 과장된 칭찬과 감탄.

반드시 정해진 출력 형식만 지키고, 그 밖의 설명이나 인사말은 쓰지 마세요.`;

const titleList = existingTitles.map((t) => `- ${t}`).join("\n") || "- (없음)";
const userPrompt = `카테고리: ${category.name}
카테고리 소개: ${category.description}
이미 쓴 글 제목(겹치지 않는 새 주제를 고를 것):
${titleList}

이 카테고리에서 글쓰기를 처음 배우는 사람에게 바로 도움이 되는 주제 하나를 골라 블로그 글을 쓰세요.

구성과 분량 (공백 포함 글자 수. 각 본문은 ${TARGET}자를 목표로 쓰고, 반드시 ${MIN}자 이상 ${MAX}자 이하):
- 서론: 독자가 "어, 나도 그런데?" 하고 궁금해지도록 장면·질문·의외의 사실로 시작하고, 이 글이 전하려는 주제를 분명히 담습니다.
- 본론1~3: 소주제 정확히 3개. 각각 소제목(20자 이내)과 본문. 바로 따라 할 수 있는 구체적인 방법과 짧은 예시를 담습니다.
- 결론: 제목(20자 이내)과 본문. 서론의 주제를 다시 꺼내 수미쌍관을 이루고, 서론의 장면이나 질문에 답하며 마무리합니다.
- 주제어: 주제를 대표하는 2~8자 핵심어. 서론 본문과 결론 본문에 이 단어가 글자 그대로 들어가야 합니다.
- 사진: 각 섹션 분위기에 맞는 사진을 찾을 영어 검색어 2~4단어 (예: notebook coffee desk).
- 본문에는 마크다운 기호(#, *, 대괄호, 링크)를 쓰지 않습니다.

출력 형식 (이 형식 그대로, 줄 머리의 이름과 === 구분선을 바꾸지 말 것):
제목: 검색에 잘 걸리는 글 제목(40자 이내)
주소: 한글-하이픈-주소(3~6단어)
요약: 검색 결과에 보일 요약(80~150자)
태그: 태그1, 태그2, 태그3, 태그4
주제: 이 글이 전하려는 주제 한 문장
주제어: 핵심어
=== 서론
사진: english keywords
서론 본문
=== 본론1: 소제목
사진: english keywords
본론1 본문
=== 본론2: 소제목
사진: english keywords
본론2 본문
=== 본론3: 소제목
사진: english keywords
본론3 본문
=== 결론: 결론 제목
사진: english keywords
결론 본문`;

const BANNED = ["결론적으로", "요약하자면", "알아보겠습니다", "살펴보겠습니다", "알아볼까요", "살펴볼까요", "다양한", "마무리하며", "이 글에서는", "첫째", "둘째", "셋째"];
const len = (s: string) => [...s.trim()].length;

function validate(g: Generated): string[] {
  const errs: string[] = [];
  const LABEL = { title: "제목", slug: "주소", excerpt: "요약", topic: "주제", topic_keyword: "주제어" } as const;
  for (const k of Object.keys(LABEL) as (keyof typeof LABEL)[])
    if (!g[k]?.trim()) errs.push(`${LABEL[k]}: 줄이 비어 있습니다`);
  if (g.tags.length < 3) errs.push("태그: 4~6개를 쉼표로 구분해 넣으세요");
  if (errs.length) return errs;
  if (existingTitles.includes(g.title.trim())) errs.push("제목: 이미 있는 제목입니다. 다른 주제로 쓰세요");
  if (!toSlug(g.slug)) errs.push("주소: 한글·영문·숫자와 하이픈으로 쓰세요");
  if (len(g.excerpt) < 60 || len(g.excerpt) > 160) errs.push(`요약: ${len(g.excerpt)}자입니다. 80~150자로 맞추세요`);

  const sections: [string, Section, boolean][] = [
    ["서론", g.intro, false],
    ...g.body.map((b, i): [string, Section, boolean] => [`본론${i + 1}`, b, true]),
    ["결론", g.conclusion, true],
  ];
  for (const [name, s, needsTitle] of sections) {
    const n = len(s.text);
    if (n < MIN) errs.push(`${name}: 본문이 ${n}자입니다. ${MIN - n}자 이상 늘려 ${TARGET}자로 맞추세요`);
    if (n > MAX) errs.push(`${name}: 본문이 ${n}자입니다. ${n - MAX}자 이상 줄여 ${TARGET}자로 맞추세요`);
    for (const w of BANNED) if (s.text.includes(w)) errs.push(`${name}: "${w}" 같은 AI 티 나는 표현을 빼세요`);
    if (/\p{Extended_Pictographic}/u.test(s.text)) errs.push(`${name}: 이모지를 빼세요`);
    if ((s.text.match(/!/g) ?? []).length > 1) errs.push(`${name}: 느낌표는 한 번까지만 쓰세요`);
    if (/[#*[\]<>]/.test(s.text)) errs.push(`${name}: 마크다운·HTML 기호를 빼세요`);
    if (!s.image_query.trim()) errs.push(`${name}: "사진:" 줄이 없습니다`);
    if (needsTitle && (!s.title?.trim() || len(s.title) > 25)) errs.push(`${name}: 제목을 20자 이내로 넣으세요`);
  }
  const kw = g.topic_keyword.trim();
  if (!g.intro.text.includes(kw)) errs.push(`서론: 주제어 "${kw}" 가 글자 그대로 들어가야 합니다`);
  if (!g.conclusion.text.includes(kw)) errs.push(`결론: 주제어 "${kw}" 를 다시 넣어 서론과 수미쌍관을 이루세요`);
  return errs;
}

// 태그 형식 응답 → Generated. (JSON 은 본문 속 큰따옴표가 이스케이프되지 않아 자주 깨져서 쓰지 않는다)
function parseTagged(text: string): Generated {
  const t = text.replace(/\r/g, "").replace(/^```\w*$/gm, "");
  const [preamble, ...blocks] = t.split(/^===\s*/m);
  const field = (name: string) => preamble.match(new RegExp(`^${name}\\s*[:：]\\s*(.+)$`, "m"))?.[1].trim() ?? "";
  const section = (block: string): Section => {
    const [head, ...rest] = block.split("\n");
    const colon = head.search(/[:：]/);
    const lines = rest.map((l) => l.trim()).filter(Boolean);
    const img = lines.findIndex((l) => /^사진\s*[:：]/.test(l));
    return {
      title: colon >= 0 ? head.slice(colon + 1).trim() : "",
      image_query: img >= 0 ? lines[img].replace(/^사진\s*[:：]\s*/, "") : "",
      text: lines.filter((_, i) => i !== img).join(" ").replace(/\s+/g, " ").trim(),
    };
  };
  const find = (re: RegExp) => blocks.find((b) => re.test(b.split("\n")[0].trim()));
  const intro = find(/^서론/);
  const body = [1, 2, 3].map((n) => find(new RegExp(`^본론\\s*${n}`)));
  const conclusion = find(/^결론/);
  if (!intro || body.some((b) => !b) || !conclusion) throw new Error("=== 서론, === 본론1~3, === 결론 구분선을 모두 넣어야 합니다");
  return {
    title: field("제목"),
    slug: field("주소"),
    excerpt: field("요약"),
    tags: field("태그").split(",").map((x) => x.trim()).filter(Boolean),
    topic: field("주제"),
    topic_keyword: field("주제어"),
    intro: section(intro),
    body: body.map((b) => section(b!)),
    conclusion: section(conclusion),
  };
}

type Message = { role: "system" | "user" | "assistant"; content: string };
async function chat(messages: Message[]): Promise<string> {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await fetch("https://api.exaone.ai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${EXAONE_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: MODEL, messages, max_tokens: 12000, temperature: 0.8, reasoning_effort: EFFORT, stream: false }),
      signal: AbortSignal.timeout(300_000),
    });
    if (res.status === 401 || res.status === 403)
      throw new Error("EXAONE 인증 실패: 키가 만료(발급 후 30일)됐거나 잘못됐습니다. 새 키를 발급해 EXAONE_API_KEY 를 바꾸세요.");
    if (res.status === 429 || res.status >= 500) {
      const wait = Number(res.headers.get("retry-after-ms")) || Number(res.headers.get("retry-after")) * 1000 || 15_000 * attempt;
      console.warn(`EXAONE ${res.status}, ${Math.round(wait / 1000)}초 뒤 다시 시도`);
      await sleep(Math.min(wait, 60_000));
      continue;
    }
    if (!res.ok) throw new Error(`EXAONE 오류 ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const data = await res.json();
    return String(data.choices?.[0]?.message?.content ?? "").trim();
  }
  throw new Error("EXAONE 요청이 계속 실패했습니다 (429/5xx)");
}

console.log(`카테고리: ${category.name} (모델 ${MODEL}, reasoning ${EFFORT})`);
const messages: Message[] = [
  { role: "system", content: SYSTEM },
  { role: "user", content: userPrompt },
];
let g: Generated | null = null;
for (let round = 1; round <= ROUNDS; round++) {
  const reply = await chat(messages);
  let errs: string[];
  let parsed: Generated | null = null;
  try {
    parsed = parseTagged(reply);
    errs = validate(parsed);
  } catch (e) {
    errs = [`형식을 읽을 수 없습니다: ${(e as Error).message}. 정해진 출력 형식을 그대로 지키세요`];
  }
  if (!errs.length) {
    g = parsed;
    console.log(`글 생성 통과 (${round}번째 응답)`);
    break;
  }
  console.warn(`${round}번째 응답 검사 실패:\n  - ${errs.join("\n  - ")}`);
  messages.push({ role: "assistant", content: reply });
  messages.push({
    role: "user",
    content: `아래 문제를 모두 고쳐 같은 출력 형식으로 글 전체를 다시 출력하세요. 고칠 곳 외의 내용은 최대한 유지하세요. 분량을 고칠 때는 ${TARGET}자를 목표로 하세요.\n- ${errs.join("\n- ")}`,
  });
}
if (!g) throw new Error(`${ROUNDS}번 시도해도 조건을 만족하는 글을 받지 못해 발행하지 않습니다`);
const post: Generated = g;

// ── 3. 섹션별 사진 (Unsplash 우선, 없으면 Pixabay) ───────────────────────────
type Img = { url: string; alt: string; credit: string; trigger?: string; download?: { from: string; to: URL } };
const nextNo = String(Math.max(0, ...readdirSync(postsDir).map((f) => Number(f.slice(0, 3)) || 0)) + 1).padStart(3, "0");
const usedThisPost = new Set<string>();
const clean = (s: string) => s.replace(/[[\]()\n]/g, " ").replace(/\s+/g, " ").trim();

async function fromUnsplash(query: string, label: string): Promise<Img | null> {
  if (!UNSPLASH_KEY) return null;
  const res = await fetch(
    `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&orientation=landscape&per_page=15&content_filter=high`,
    { headers: { Authorization: `Client-ID ${UNSPLASH_KEY}`, "Accept-Version": "v1" }, signal: AbortSignal.timeout(30_000) },
  );
  if (!res.ok) {
    console.warn(`Unsplash ${res.status} (${query})`);
    return null;
  }
  const { results = [] } = await res.json();
  for (const p of results) {
    const base = String(p.urls?.regular ?? "").split("?")[0];
    if (!base || usedThisPost.has(base) || allText.includes(base)) continue; // 이 글과 기존 글에 쓴 사진은 건너뜀
    usedThisPost.add(base);
    return {
      url: p.urls.regular, // Unsplash 규정: API 가 준 주소를 그대로 직접 링크해야 한다
      alt: clean(`${label} - ${p.alt_description ?? p.description ?? "관련 사진"}`),
      credit: `사진: [${clean(p.user.name)}](${p.user.links.html}?${UTM}) / [Unsplash](https://unsplash.com/?${UTM})`,
      trigger: p.links.download_location, // Unsplash 규정: 사진을 쓰면 다운로드 이벤트를 보낸다
    };
  }
  return null;
}

async function fromPixabay(query: string, label: string): Promise<Img | null> {
  if (!PIXABAY_KEY) return null;
  const res = await fetch(
    `https://pixabay.com/api/?key=${PIXABAY_KEY}&q=${encodeURIComponent(query)}&image_type=photo&orientation=horizontal&safesearch=true&per_page=20&min_width=1200`,
    { signal: AbortSignal.timeout(30_000) },
  );
  if (!res.ok) {
    console.warn(`Pixabay ${res.status} (${query})`);
    return null;
  }
  const { hits = [] } = await res.json();
  for (const h of hits) {
    const file = `pixabay-${h.id}.jpg`;
    if (usedThisPost.has(file) || allText.includes(file)) continue;
    usedThisPost.add(file);
    return {
      url: `/images/posts/${nextNo}/${file}`, // Pixabay 규정: 직접 링크 금지, 내려받아 우리 서버에서 제공
      // Pixabay 태그는 중복이 많아("lamp, lamp, ...") 겹치지 않는 앞쪽 3개만 쓴다
      alt: clean(`${label} - ${[...new Set(String(h.tags ?? "").split(",").map((t) => t.trim()).filter(Boolean))].slice(0, 3).join(", ") || "관련 사진"}`),
      credit: `사진: [${clean(h.user)}](https://pixabay.com/users/${encodeURIComponent(h.user)}-${h.user_id}/) / [Pixabay](${h.pageURL})`,
      download: { from: h.largeImageURL, to: new URL(`public/images/posts/${nextNo}/${file}`, root) },
    };
  }
  return null;
}

async function findImage(query: string, label: string): Promise<Img> {
  const words = query.trim().split(/\s+/);
  for (const q of [query, words.slice(0, 2).join(" "), "writing notebook desk"]) {
    const img = (await fromUnsplash(q, label)) ?? (await fromPixabay(q, label));
    if (img) return img;
  }
  throw new Error(`"${query}" 에 맞는 사진을 Unsplash·Pixabay 에서 찾지 못했습니다`);
}

const sections = [
  { label: "서론", s: post.intro },
  ...post.body.map((s) => ({ label: s.title!.trim(), s })),
  { label: post.conclusion.title!.trim(), s: post.conclusion },
];
const images: Img[] = [];
for (const { label, s } of sections) images.push(await findImage(s.image_query, label));

// ── 4. 원고 만들기 ───────────────────────────────────────────────────────────
const one = (s: string) => s.replace(/\s+/g, " ").trim();
let slug = toSlug(post.slug);
while (posts.some((p) => p.slug === slug)) slug = `${slug}-2`;
const now = new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 19) + "+09:00";
const figure = (img: Img) => `![${img.alt}](${img.url})\n\n*${img.credit}*`;
const tags = [category.name, ...post.tags.map(one)].filter((t, i, a) => t && a.indexOf(t) === i).slice(0, 7);
const bodyMd = post.body.map((b, i) => `## ${one(b.title!)}\n\n${figure(images[i + 1])}\n\n${one(b.text)}`).join("\n\n");

const markdown = `---
title: ${one(post.title)}
slug: ${slug}
category: ${category.name}
tags: ${tags.join(", ")}
excerpt: ${one(post.excerpt)}
thumbnail: ${images[0].url}
publish_at: ${now}
generated_by: ${MODEL}
---
${figure(images[0])}

> **오늘의 주제** ${one(post.topic)}

${one(post.intro.text)}

${bodyMd}

## ${one(post.conclusion.title!)}

${figure(images[4])}

${one(post.conclusion.text)}
`;

const file = `${nextNo}-${slug}.md`;
if (DRY) {
  console.log(`\n[dry-run] ${file}\n${markdown}`);
  console.log(sections.map(({ label, s }) => `${label}: ${len(s.text)}자`).join(" / "));
  process.exit(0);
}

// 사진 내려받기(Pixabay) → 원고 저장 → 전체 원고 검사 → 다운로드 이벤트(Unsplash) → SQL
const imgDir = new URL(`public/images/posts/${nextNo}/`, root);
const fileUrl = new URL(file, postsDir);
try {
  for (const img of images.filter((i) => i.download)) {
    const res = await fetch(img.download!.from, { signal: AbortSignal.timeout(60_000) });
    if (!res.ok) throw new Error(`Pixabay 사진 다운로드 실패 ${res.status}`);
    mkdirSync(imgDir, { recursive: true });
    writeFileSync(img.download!.to, Buffer.from(await res.arrayBuffer()));
  }
  writeFileSync(fileUrl, markdown);
  const draft = readPosts().find((p) => p.file === file); // 링크·굵게·이미지 등 기존 원고 검사를 그대로 통과해야 한다
  if (!draft) throw new Error("생성한 원고를 다시 읽지 못했습니다");

  const sqlFile = join(process.env.RUNNER_TEMP ?? tmpdir(), "publish-post.sql");
  writeFileSync(sqlFile, upsertSql([draft]));
  for (const img of images.filter((i) => i.trigger))
    await fetch(img.trigger!, { headers: { Authorization: `Client-ID ${UNSPLASH_KEY}` } }).catch(() => undefined);

  console.log(`생성: ${file} (${draft.title})`);
  output("slug", draft.slug);
  output("file", file);
  output("title", draft.title);
  output("sql", sqlFile);
  output("category", category.name);
} catch (e) {
  rmSync(fileUrl, { force: true });
  rmSync(imgDir, { recursive: true, force: true });
  throw e;
}
