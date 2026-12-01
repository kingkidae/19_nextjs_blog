// next.config.ts 에서도 import 하므로 Next 런타임 의존성을 넣지 말 것.

export const SITE_NAME = "쉽게 쓰는 글쓰기";
export const SITE_DESCRIPTION =
  "문장 쓰기 기초부터 소설, 시, 에세이, 논술, 논문, 자기소개서, 블로그, 홍보 글, 상품 리뷰까지. 처음 쓰는 사람도 따라 할 수 있게 글쓰기를 기초부터 차근차근 설명합니다.";

// 카테고리 목록 (이 순서대로 메뉴에 표시). 주소는 공백을 하이픈으로: /category/소설-쓰기
export const CATEGORIES = [
  { name: "글쓰기 기초", description: "문장 쓰기, 문단 나누기, 퇴고까지 모든 글의 바탕이 되는 글쓰기 기본기를 정리합니다." },
  { name: "소설 쓰기", description: "아이디어를 줄거리로 만들고 인물과 플롯을 세워 첫 소설을 완성하는 방법을 안내합니다." },
  { name: "시 쓰기", description: "감정을 장면으로 바꾸고, 비유와 행갈이로 짧고 깊게 표현하는 시 쓰기를 배웁니다." },
  { name: "에세이 쓰기", description: "일상의 경험을 생각이 담긴 한 편의 에세이로 바꾸는 방법을 알려 드립니다." },
  { name: "논술 준비", description: "제시문 읽기부터 개요 짜기, 답안 작성까지 논술 시험을 차근차근 준비합니다." },
  { name: "논문 작성", description: "논문의 기초부터 주제 선정, 연구 질문, 구조, 일정까지 논문 작성법을 단계별로 설명합니다." },
  { name: "자기소개서 쓰기", description: "문항을 분석하고 경험을 근거로 바꿔 쓰는 자기소개서 작성법을 정리합니다." },
  { name: "블로그 포스팅", description: "검색에 노출되고 끝까지 읽히는 블로그 글의 구조와 제목 짓는 법을 다룹니다." },
  { name: "홍보 게시글 쓰기", description: "행사, 가게, 서비스를 알리는 홍보·공지 글을 효과적으로 쓰는 방법을 배웁니다." },
  { name: "상품 리뷰 작성", description: "읽는 사람에게 실제로 도움이 되는 솔직하고 구체적인 상품 리뷰 쓰는 법을 알려 드립니다." },
] as const;

export type CategoryName = (typeof CATEGORIES)[number]["name"];

export const categorySlug = (name: string) => name.trim().replace(/\s+/g, "-");
export const findCategory = (slug: string) => CATEGORIES.find((c) => categorySlug(c.name) === slug);
export const isCategory = (name: string): name is CategoryName => CATEGORIES.some((c) => c.name === name);
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

// next/image 허용 호스트: Unsplash(자동 발행 글) + Supabase Storage + IMAGE_HOSTS
export const IMAGE_HOSTS = [
  "images.unsplash.com",
  ...(process.env.SUPABASE_URL ? [new URL(process.env.SUPABASE_URL).hostname] : []),
  ...(process.env.IMAGE_HOSTS ?? "").split(",").map((h) => h.trim()).filter(Boolean),
];

// Unsplash 규정상 사진은 API 가 준 주소로 직접 링크해야 하므로 Next 이미지 최적화(우리 서버 경유)를 쓰지 않는다
export const mustHotlink = (src: string) => src.startsWith("https://images.unsplash.com/");

export const postPath = (slug: string) => `/blog/${encodeURIComponent(slug)}`;
export const categoryPath = (category: string) => `/category/${encodeURIComponent(categorySlug(category))}`;

// 한글 동적 params 가 퍼센트 인코딩된 채로 들어오는 경우가 있어 디코딩한다 (Next 16.4 실측).
// slug·카테고리는 저장 시 % 를 금지하므로 이미 디코딩된 값에 적용해도 그대로다.
export const decodeParam = (value: string) => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

// 한글 경로는 퍼센트 인코딩, 한글 도메인은 punycode 로 바뀐 절대 URL
export const absoluteUrl = (path: string) => new URL(path, SITE_URL).href;

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("ko-KR", { dateStyle: "long", timeZone: "Asia/Seoul" }).format(new Date(iso));
