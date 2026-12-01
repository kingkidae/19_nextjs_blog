import type { Metadata } from "next";
import PostCard from "@/components/PostCard";
import { getPublishedPosts } from "@/lib/posts";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

export const revalidate = 3600;

export const metadata: Metadata = {
  alternates: { canonical: "/", types: { "application/rss+xml": "/rss.xml" } },
};

export default async function Home() {
  const posts = await getPublishedPosts(30);

  return (
    <main>
      <h1 className="text-2xl font-bold sm:text-3xl">{SITE_NAME}</h1>
      <p className="mt-2 text-muted">{SITE_DESCRIPTION}</p>

      <section aria-label="최신 글" className="mt-10 flex flex-col gap-8">
        {posts.length === 0 ? <p className="text-muted">아직 공개된 글이 없습니다.</p> : posts.map((p) => <PostCard key={p.id} post={p} />)}
      </section>
    </main>
  );
}
