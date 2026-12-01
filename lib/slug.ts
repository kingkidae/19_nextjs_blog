// 한글·영문·숫자만 남기고 공백은 하이픈으로. 예) "논문 초록 쓰는 법 (예시)" → "논문-초록-쓰는-법-예시"
export function toSlug(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .normalize("NFC")
    .replace(/[\s_]+/g, "-")
    .replace(/[^\p{L}\p{N}-]/gu, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

// Markdown 본문에서 alt 가 비어 있는 이미지 주소 목록. ![](url) / ![  ](url)
export function imagesWithoutAlt(markdown: string): string[] {
  return [...markdown.matchAll(/!\[\s*\]\(\s*([^)\s]*)/g)].map((m) => m[1]);
}

// Markdown 본문의 이미지 주소 목록
export function imageUrls(markdown: string): string[] {
  return [...markdown.matchAll(/!\[[^\]]*\]\(\s*([^)\s]+)/g)].map((m) => m[1]);
}

// next/image 가 불러올 수 있는 주소인지 (https + 허용 호스트, 또는 /public 경로)
export function isAllowedImage(url: string, hosts: string[]): boolean {
  if (url.startsWith("/") && !url.startsWith("//")) return true;
  try {
    const u = new URL(url);
    return u.protocol === "https:" && hosts.includes(u.hostname);
  } catch {
    return false;
  }
}
