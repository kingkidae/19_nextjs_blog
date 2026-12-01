import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { formatDate, postPath } from "@/lib/site";

export default async function AdminHome() {
  const supabase = await requireAdmin();
  const { data: posts, error } = await supabase
    .from("posts")
    .select("id, slug, title, category, published, created_at")
    .order("created_at", { ascending: false });
  if (error) throw error;
  const now = new Date().toISOString();
  const status = (p: { published: boolean; created_at: string }) =>
    !p.published ? "비공개" : p.created_at > now ? "예약" : "공개";

  return (
    <main>
      <h1 className="text-2xl font-bold">글 관리</h1>
      {posts.length === 0 ? (
        <p className="mt-6 text-muted">
          글이 없습니다. <Link href="/admin/new" className="text-accent underline">첫 글 쓰기</Link>
        </p>
      ) : (
        <ul className="mt-6 divide-y divide-border">
          {posts.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
              <span className={`rounded px-2 py-0.5 text-xs ${status(p) === "공개" ? "bg-green-500/15 text-green-700 dark:text-green-400" : status(p) === "예약" ? "bg-blue-500/15 text-blue-700 dark:text-blue-300" : "bg-foreground/10 text-muted"}`}>
                {status(p)}
              </span>
              <Link href={`/admin/edit/${p.id}`} className="min-w-0 flex-1 font-medium hover:underline">
                {p.title}
              </Link>
              <span className="text-sm text-muted">{p.category}</span>
              <span className="text-sm text-muted">{formatDate(p.created_at)}</span>
              {status(p) === "공개" && (
                <Link href={postPath(p.slug)} className="text-sm text-accent underline">
                  보기
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
