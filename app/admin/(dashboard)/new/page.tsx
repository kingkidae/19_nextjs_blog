import { PostForm } from "@/components/AdminForms";

export default function NewPostPage() {
  return (
    <main>
      <h1 className="mb-6 text-2xl font-bold">새 글 쓰기</h1>
      <PostForm />
    </main>
  );
}
