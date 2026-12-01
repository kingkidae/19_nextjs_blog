// 원고마다 1200x675 썸네일 PNG 를 만든다 (목록 카드, og:image, twitter:image, JSON-LD 에 쓰임).
// 사용: node scripts/make-thumbnails.mts  → public/images/posts/<번호>/thumb.png
// SNS 미리보기는 SVG 를 지원하지 않아 PNG 로 굽는다. 한글 글꼴은 이 PC 의 맑은 고딕을 쓴다.
import { mkdirSync } from "node:fs";
import sharp from "sharp";
import { SITE_NAME } from "../lib/site.ts";
import { readPosts } from "./read-posts.mts";

const W = 1200;
const H = 675;
const FONT = "'Malgun Gothic','Apple SD Gothic Neo','Noto Sans KR',sans-serif";
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// 글자 폭 어림값(em): 한글·전각 1, 영문·숫자 0.58, 공백 0.3
const textWidth = (s: string, size: number) =>
  [...s].reduce((w, ch) => w + (ch === " " ? 0.3 : /[\u0000-ÿ]/.test(ch) ? 0.58 : 1), 0) * size;

// 띄어쓰기 단위로 maxWidth 안에 들어가게 줄바꿈
function wrap(text: string, size: number, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && textWidth(next, size) > maxWidth) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  return [...lines, line];
}

// 카테고리별 배경색 [어두운 쪽, 밝은 쪽, 강조]. 없는 카테고리는 기본(파랑)
const PALETTE: Record<string, [string, string, string]> = {
  "글쓰기 기초": ["#0f172a", "#334155", "#94a3b8"],
  "소설 쓰기": ["#1e1b4b", "#4c1d95", "#a78bfa"],
  "시 쓰기": ["#3b0764", "#831843", "#f9a8d4"],
  "에세이 쓰기": ["#1c1917", "#78350f", "#fcd34d"],
  "논술 준비": ["#022c22", "#065f46", "#6ee7b7"],
  "논문 작성": ["#0f172a", "#1e3a8a", "#93c5fd"],
  "자기소개서 쓰기": ["#082f49", "#0e7490", "#67e8f9"],
  "블로그 포스팅": ["#1a2e05", "#3f6212", "#bef264"],
  "홍보 게시글 쓰기": ["#450a0a", "#9a3412", "#fdba74"],
  "상품 리뷰 작성": ["#172554", "#4338ca", "#c7d2fe"],
};

function svg(category: string, title: string): string {
  const [dark, light, accent] = PALETTE[category] ?? PALETTE["논문 작성"];
  const [main, sub] = title.includes(": ") ? title.split(/: (.*)/s) : [title, ""];
  const mainSize = 76;
  const mainLines = wrap(main, mainSize, 1040);
  const subLines = sub ? wrap(sub, 40, 1040) : [];
  const lineH = mainSize * 1.2; // 제목 줄 간격 (기준선 사이)
  const subGap = 76; // 마지막 제목 줄 → 첫 부제 줄
  const subLineH = 52;
  const blockH = mainSize + (mainLines.length - 1) * lineH + (subLines.length ? subGap + (subLines.length - 1) * subLineH : 0);
  const top = 210 + (330 - blockH) / 2; // 제목 영역(210~540) 세로 가운데
  const tspans: string[] = [];
  mainLines.forEach((l, i) =>
    tspans.push(`<text x="80" y="${top + mainSize + i * lineH}" font-size="${mainSize}" font-weight="700" fill="#ffffff">${esc(l)}</text>`),
  );
  const subTop = top + mainSize + (mainLines.length - 1) * lineH + subGap;
  subLines.forEach((l, i) =>
    tspans.push(`<text x="80" y="${subTop + i * subLineH}" font-size="40" fill="#cbd5e1">${esc(l)}</text>`),
  );
  const chipW = textWidth(category, 28) + 48;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="${FONT}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${dark}"/><stop offset="1" stop-color="${light}"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  <circle cx="1080" cy="120" r="260" fill="${accent}" opacity="0.12"/>
  <text x="80" y="96" font-size="30" font-weight="700" fill="${accent}">${esc(SITE_NAME)}</text>
  <rect x="80" y="130" width="${chipW}" height="52" rx="26" fill="#ffffff" fill-opacity="0.12"/>
  <text x="${80 + chipW / 2}" y="166" font-size="28" fill="#e2e8f0" text-anchor="middle">${esc(category)}</text>
  ${tspans.join("\n  ")}
  <rect x="80" y="590" width="120" height="6" rx="3" fill="${accent}"/>
  <text x="${W - 80}" y="604" font-size="26" fill="#cbd5e1" fill-opacity="0.8" text-anchor="end">기초부터 차근차근 배우는 글쓰기</text>
</svg>`;
}

for (const p of readPosts({ checkThumbnail: false })) {
  const outDir = new URL(`../public/images/posts/${p.no}/`, import.meta.url);
  mkdirSync(outDir, { recursive: true });
  await sharp(Buffer.from(svg(p.category, p.title))).png({ compressionLevel: 9 }).toFile(new URL("thumb.png", outDir).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
  console.log(`${p.file} → /images/posts/${p.no}/thumb.png`);
}
