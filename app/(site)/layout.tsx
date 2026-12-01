import CategoryNav from "@/components/CategoryNav";
import { getCategories } from "@/lib/posts";

// 방문자 페이지(홈, 카테고리, 글) 공통 2단 레이아웃: 왼쪽 카테고리, 오른쪽 게시물. /admin 에는 적용되지 않는다.
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const categories = await getCategories();
  return (
    <div className="md:grid md:grid-cols-[12rem_minmax(0,1fr)] md:gap-10 lg:grid-cols-[14rem_minmax(0,1fr)]">
      <aside className="mb-8 md:mb-0">
        <CategoryNav categories={categories} />
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
