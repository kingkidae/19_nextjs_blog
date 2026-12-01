import type { Metadata } from "next";
import Link from "next/link";
import PostCard from "@/components/PostCard";
import { getCategories, getPublishedPosts } from "@/lib/posts";
import { categoryPath, SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

export const revalidate = 3600;

export const metadata: Metadata = {
  alternates: { canonical: "/", types: { "application/rss+xml": "/rss.xml" } },
};

export default async function Home() {
  const [posts, categories] = await Promise.all([getPublishedPosts(30), getCategories()]);

  return (
    <main>
      <h1 className="text-2xl font-bold sm:text-3xl">{SITE_NAME}</h1>
      <p className="mt-2 text-muted">{SITE_DESCRIPTION}</p>

      {categories.length > 0 && (
        <nav aria-label="카테고리" className="mt-6 flex flex-wrap gap-2">
          {categories.map((c) => (
            <Link key={c.name} href={categoryPath(c.name)} className="rounded-full border border-border px-3 py-1 text-sm hover:border-accent">
              {c.name}
            </Link>
          ))}
        </nav>
      )}

      <section aria-label="최신 글" className="mt-10 flex flex-col gap-8">
        {posts.length === 0 ? <p className="text-muted">아직 공개된 글이 없습니다.</p> : posts.map((p) => <PostCard key={p.id} post={p} />)}
      </section>
    </main>
  );
}
