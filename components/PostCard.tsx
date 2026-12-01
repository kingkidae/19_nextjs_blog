import Image from "next/image";
import Link from "next/link";
import type { PostSummary } from "@/lib/posts";
import { categoryPath, formatDate, mustHotlink, postPath } from "@/lib/site";

// 목록 카드. 제목은 h2 (목록 페이지의 h1 은 페이지 제목)
export default function PostCard({ post }: { post: PostSummary }) {
  return (
    <article className="flex flex-col gap-4 border-b border-border pb-8 sm:flex-row">
      {post.thumbnail && (
        <Link href={postPath(post.slug)} className="shrink-0 sm:w-56">
          <Image
            src={post.thumbnail}
            alt={post.title}
            unoptimized={mustHotlink(post.thumbnail)}
            width={448}
            height={252}
            sizes="(min-width: 640px) 224px, 100vw"
            className="aspect-video w-full rounded-lg object-cover"
          />
        </Link>
      )}
      <div className="min-w-0">
        <Link href={categoryPath(post.category)} className="text-sm font-medium text-accent">
          {post.category}
        </Link>
        <h2 className="mt-1 text-xl font-bold leading-snug">
          <Link href={postPath(post.slug)} className="hover:underline">
            {post.title}
          </Link>
        </h2>
        {post.excerpt && <p className="mt-2 line-clamp-3 text-muted">{post.excerpt}</p>}
        <time dateTime={post.created_at} className="mt-2 block text-sm text-muted">
          {formatDate(post.created_at)}
        </time>
      </div>
    </article>
  );
}
