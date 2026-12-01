import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PostCard from "@/components/PostCard";
import { getCategories, getPostsByCategory } from "@/lib/posts";
import { categoryPath, decodeParam } from "@/lib/site";

export const revalidate = 3600;

export async function generateStaticParams() {
  const categories = await getCategories();
  return categories.map((c) => ({ category: c.name }));
}

export async function generateMetadata({ params }: PageProps<"/category/[category]">): Promise<Metadata> {
  const category = decodeParam((await params).category);
  return {
    title: `${category} 글 모음`,
    description: `${category} 카테고리의 논문 작성 가이드를 모았습니다.`,
    alternates: { canonical: categoryPath(category) },
  };
}

export default async function CategoryPage({ params }: PageProps<"/category/[category]">) {
  const category = decodeParam((await params).category);
  const posts = await getPostsByCategory(category);
  if (posts.length === 0) notFound();

  return (
    <main>
      <h1 className="text-2xl font-bold sm:text-3xl">{category}</h1>
      <p className="mt-2 text-muted">글 {posts.length}개</p>
      <section className="mt-10 flex flex-col gap-8">
        {posts.map((p) => (
          <PostCard key={p.id} post={p} />
        ))}
      </section>
    </main>
  );
}
