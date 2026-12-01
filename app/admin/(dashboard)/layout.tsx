import Link from "next/link";
import { logout } from "../actions";
import { requireAdmin } from "@/lib/auth";

// 로그인 페이지를 뺀 관리자 화면 전체를 보호한다
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <>
      <nav className="mb-8 flex flex-wrap items-center gap-4 border-b border-border pb-4 text-sm">
        <Link href="/admin" className="font-medium">
          글 목록
        </Link>
        <Link href="/admin/new" className="font-medium">
          새 글
        </Link>
        <form action={logout} className="ml-auto">
          <button className="text-muted underline">로그아웃</button>
        </form>
      </nav>
      {children}
    </>
  );
}
