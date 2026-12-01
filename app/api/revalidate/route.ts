import { timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";

// GitHub Actions 가 글을 발행한 직후 호출해 목록·글·sitemap·RSS 캐시를 바로 갱신한다.
// 호출: POST /api/revalidate  헤더 x-revalidate-secret: <REVALIDATE_SECRET>
// REVALIDATE_SECRET 이 설정되지 않은 환경에서는 항상 거부한다. (호출이 없어도 ISR 주기 1시간 안에는 반영된다)
export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET ?? "";
  const given = request.headers.get("x-revalidate-secret") ?? "";
  const ok =
    secret.length > 0 &&
    given.length === secret.length &&
    timingSafeEqual(Buffer.from(given), Buffer.from(secret));
  if (!ok) return Response.json({ revalidated: false }, { status: 401 });

  revalidatePath("/", "layout");
  return Response.json({ revalidated: true });
}
