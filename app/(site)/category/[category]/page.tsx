import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import PostCard from "@/components/PostCard";
import { getCategories, getPostsByCategory } from "@/lib/posts";
import { categoryPath, categorySlug, decodeParam, findCategory } from "@/lib/site";

export const revalidate = 3600;

// 예전 카테고리 주소 → 새 카테고리 (논문 연재가 하위 카테고리였던 시절의 주소)
const LEGACY: Record<string, string> = { "논문 기초": "논문 작성", "주제 정하기": "논문 작성" };

export async function generateStaticParams() {
  const categories = await getCategories();
  return categories.map((c) => ({ category: categorySlug(c.name) }));
}

export async function generateMetadata({ params }: PageProps<"/category/[category]">): Promise<Metadata> {
  const category = findCategory(decodeParam((await params).category));
  if (!category) return {};
  return {
    title: `${category.name} 글 모음`,
    description: category.description,
    alternates: { canonical: categoryPath(category.name) },
  };
}

export default async function CategoryPage({ params }: PageProps<"/category/[category]">) {
  const param = decodeParam((await params).category);
  const category = findCategory(param);
  if (!category) {
    const moved = LEGACY[param] ?? LEGACY[param.replace(/-/g, " ")];
    if (moved) permanentRedirect(categoryPath(moved));
    notFound();
  }
  const posts = await getPostsByCategory(category.name);
  // 아직 공개된 글이 없는 카테고리는 빈 페이지 대신 404 (얇은 페이지가 색인되지 않게)
  if (posts.length === 0) notFound();

  return (
    <main>
      <h1 className="text-2xl font-bold sm:text-3xl">{category.name}</h1>
      <p className="mt-2 text-muted">{category.description}</p>
      <p className="mt-1 text-sm text-muted">글 {posts.length}개</p>
      <section className="mt-10 flex flex-col gap-8">
        {posts.map((p) => (
          <PostCard key={p.id} post={p} />
        ))}
      </section>
    </main>
  );
}
