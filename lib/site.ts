// next.config.ts 에서도 import 하므로 Next 런타임 의존성을 넣지 말 것.

export const SITE_NAME = "쉽게 배우는 논문 작성";
export const SITE_DESCRIPTION =
  "주제 선정부터 초록, 서론, 연구방법, 결론, 참고문헌 정리까지. 처음 쓰는 사람도 따라 할 수 있게 논문 작성법을 단계별로 설명합니다.";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

// next/image 허용 호스트: Supabase Storage + IMAGE_HOSTS
export const IMAGE_HOSTS = [
  ...(process.env.SUPABASE_URL ? [new URL(process.env.SUPABASE_URL).hostname] : []),
  ...(process.env.IMAGE_HOSTS ?? "").split(",").map((h) => h.trim()).filter(Boolean),
];

export const postPath = (slug: string) => `/blog/${encodeURIComponent(slug)}`;
export const categoryPath = (category: string) => `/category/${encodeURIComponent(category)}`;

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
