import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import Markdown from "@/components/Markdown";
import { getPost, getPublishedPosts, getRedirectSlug } from "@/lib/posts";
import { absoluteUrl, categoryPath, decodeParam, formatDate, mustHotlink, postPath, SITE_NAME } from "@/lib/site";

export const revalidate = 3600;

export async function generateStaticParams() {
  const posts = await getPublishedPosts();
  return posts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const slug = decodeParam((await params).slug);
  const post = await getPost(slug);
  if (!post) return {};

  const url = postPath(post.slug);
  const images = post.thumbnail ? [{ url: post.thumbnail, alt: post.title }] : undefined;
  return {
    title: post.title,
    description: post.excerpt,
    keywords: post.tags,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      title: post.title,
      description: post.excerpt,
      siteName: SITE_NAME,
      locale: "ko_KR",
      publishedTime: post.created_at,
      modifiedTime: post.updated_at,
      section: post.category,
      tags: post.tags,
      images,
    },
    twitter: {
      card: post.thumbnail ? "summary_large_image" : "summary",
      title: post.title,
      description: post.excerpt,
      images,
    },
  };
}

export default async function PostPage({ params }: PageProps<"/blog/[slug]">) {
  const slug = decodeParam((await params).slug);
  const post = await getPost(slug);

  if (!post) {
    // slug 를 바꾼 글이면 새 주소로 308 영구 리다이렉트 (검색엔진은 301 과 같게 처리)
    const current = await getRedirectSlug(slug);
    if (current) permanentRedirect(postPath(current));
    notFound();
  }

  const url = absoluteUrl(postPath(post.slug));
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    image: post.thumbnail ? [absoluteUrl(post.thumbnail)] : undefined,
    datePublished: post.created_at,
    // 예약 글을 발행 전에 고치면 updated_at 이 발행일보다 앞설 수 있다
    dateModified: post.updated_at > post.created_at ? post.updated_at : post.created_at,
    author: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
    publisher: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    articleSection: post.category,
    keywords: post.tags.join(", "),
    inLanguage: "ko-KR",
  };

  return (
    <main>
      <script
        type="application/ld+json"
        // < 를 이스케이프해 본문에 </script> 가 들어와도 태그가 깨지지 않게 한다
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <article className="mx-auto max-w-3xl">
        <header>
          <Link href={categoryPath(post.category)} className="text-sm font-medium text-accent">
            {post.category}
          </Link>
          <h1 className="mt-2 text-2xl font-bold leading-snug sm:text-4xl">{post.title}</h1>
          <p className="mt-3 text-sm text-muted">
            <time dateTime={post.created_at}>{formatDate(post.created_at)}</time>
            {post.updated_at.slice(0, 10) > post.created_at.slice(0, 10) && (
              <>
                {" · 수정 "}
                <time dateTime={post.updated_at}>{formatDate(post.updated_at)}</time>
              </>
            )}
          </p>
        </header>

        {post.thumbnail && (
          <Image
            src={post.thumbnail}
            alt={post.title}
            unoptimized={mustHotlink(post.thumbnail)}
            width={1200}
            height={675}
            priority
            sizes="(min-width: 768px) 768px, 100vw"
            className="mt-8 aspect-video w-full rounded-xl object-cover"
          />
        )}

        <div className="mt-8">
          <Markdown>{post.content}</Markdown>
        </div>

        {post.tags.length > 0 && (
          <ul aria-label="태그" className="mt-12 flex flex-wrap gap-2">
            {post.tags.map((t) => (
              <li key={t} className="rounded-full bg-foreground/5 px-3 py-1 text-sm text-muted">
                #{t}
              </li>
            ))}
          </ul>
        )}
      </article>
    </main>
  );
}
