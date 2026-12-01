import { redirect } from "next/navigation";
import { createAuthClient } from "./supabase";

export const isAdminEmail = (email?: string | null) =>
  !!email && !!process.env.ADMIN_EMAIL && email.toLowerCase() === process.env.ADMIN_EMAIL.toLowerCase();

// 관리자가 아니면 로그인 페이지로. 관리자면 세션이 실린 Supabase 클라이언트를 돌려준다.
export async function requireAdmin() {
  const supabase = await createAuthClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!isAdminEmail(user?.email)) redirect("/admin/login");
  return supabase;
}
