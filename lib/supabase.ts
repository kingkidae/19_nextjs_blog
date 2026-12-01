import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

const url = process.env.SUPABASE_URL!;
const key = process.env.SUPABASE_ANON_KEY!;

// 공개 조회용. 쿠키를 읽지 않으므로 이 클라이언트만 쓰는 페이지는 정적 생성(ISR)된다.
export const supabase = createClient(url, key, { auth: { persistSession: false } });

// 관리자용. 로그인 세션 쿠키를 실어 보내므로 RLS의 관리자 정책이 적용된다.
export async function createAuthClient() {
  const store = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // 서버 컴포넌트에서는 쿠키를 쓸 수 없다. 세션 갱신은 proxy.ts가 맡는다.
        }
      },
    },
  });
}
