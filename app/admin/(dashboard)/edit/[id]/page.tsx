import { notFound } from "next/navigation";
import { DeleteButton, PostForm } from "@/components/AdminForms";
import { requireAdmin } from "@/lib/auth";
import type { Post } from "@/lib/posts";

export default async function EditPostPage({ params }: PageProps<"/admin/edit/[id]">) {
  const { id } = await params;
  const supabase = await requireAdmin();
  const { data: post, error } = await supabase.from("posts").select("*").eq("id", id).maybeSingle<Post>();
  // 잘못된 uuid 형식이면 Postgres 가 22P02 를 돌려준다 → 없는 글로 취급
  if (error && error.code !== "22P02") throw error;
  if (!post) notFound();

  return (
    <main>
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">글 수정</h1>
        <DeleteButton id={post.id} />
      </div>
      <PostForm key={post.updated_at} post={post} />
    </main>
  );
}
