import { redirect } from "next/navigation";
import { createAuthClient } from "./supabase";

export const isAdminEmail = (email?: string | null) =>
  !!email && !!process.env.ADMIN_EMAIL && email.toLowerCase() === process.env.ADMIN_EMAIL.toLowerCase();

// 관리자가 아니면 로그인 페이지로. 관리자면 세션이 실린 Supabase 클라이언트를 돌려준다.
// 화면 진입용 확인이다. 실제 쓰기 권한은 DB 의 is_admin()(관리자 uid 비교)과 RLS 가 막는다.
export async function requireAdmin() {
  const supabase = await createAuthClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!isAdminEmail(user?.email) || !user?.email_confirmed_at) redirect("/admin/login");
  return supabase;
}
