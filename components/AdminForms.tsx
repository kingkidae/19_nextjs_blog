"use client";

import { useActionState } from "react";
import { deletePost, login, savePost, type FormState } from "@/app/admin/actions";
import type { Post } from "@/lib/posts";
import { CATEGORIES } from "@/lib/site";

const input = "w-full rounded-md border border-border bg-background px-3 py-2";
const label = "flex flex-col gap-1 text-sm font-medium";
const button = "rounded-md bg-foreground px-4 py-2 font-medium text-background disabled:opacity-50";

function ErrorBox({ state }: { state: FormState }) {
  return state?.error ? (
    <p role="alert" className="rounded-md bg-red-500/10 px-3 py-2 text-sm text-red-600 dark:text-red-400">
      {state.error}
    </p>
  ) : null;
}

export function LoginForm() {
  const [state, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <ErrorBox state={state} />
      <label className={label}>
        이메일
        <input name="email" type="email" required autoComplete="email" defaultValue={state?.values.email} className={input} />
      </label>
      <label className={label}>
        비밀번호
        <input name="password" type="password" required autoComplete="current-password" className={input} />
      </label>
      <button disabled={pending} className={button}>
        {pending ? "로그인 중…" : "로그인"}
      </button>
    </form>
  );
}

export function PostForm({ post }: { post?: Post }) {
  const [state, action, pending] = useActionState(savePost, null);
  // 저장 실패 시 React 가 폼을 초기화하므로 입력값을 state 에서 되살린다
  const v = (key: string, fallback?: string | null) => state?.values[key] ?? fallback ?? "";
  const published = state ? state.values.published === "on" : (post?.published ?? false);

  return (
    <form action={action} className="flex flex-col gap-5">
      <ErrorBox state={state} />
      {post && <input type="hidden" name="id" value={post.id} />}

      <label className={label}>
        제목 (글 페이지의 h1)
        <input name="title" required defaultValue={v("title", post?.title)} className={input} />
      </label>
      <label className={label}>
        slug (주소: /blog/slug)
        <input name="slug" defaultValue={v("slug", post?.slug)} placeholder="비워 두면 제목으로 자동 생성 (예: 블로그-제목-짓는-법)" className={input} />
        <span className="font-normal text-muted">한글 가능. 바꾸면 예전 주소는 새 주소로 자동 리다이렉트됩니다.</span>
      </label>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className={label}>
          카테고리
          <select name="category" required defaultValue={v("category", post?.category)} className={input}>
            <option value="">선택하세요</option>
            {CATEGORIES.map((c) => (
              <option key={c.name}>{c.name}</option>
            ))}
          </select>
        </label>
        <label className={label}>
          태그 (쉼표로 구분)
          <input name="tags" defaultValue={v("tags", post?.tags.join(", "))} placeholder="문장, 퇴고" className={input} />
        </label>
      </div>
      <label className={label}>
        요약 (검색 결과·SNS 공유 설명, 80~160자 권장)
        <textarea name="excerpt" rows={3} maxLength={300} defaultValue={v("excerpt", post?.excerpt)} className={input} />
      </label>
      <label className={label}>
        썸네일 이미지 주소 (alt 는 글 제목이 자동으로 쓰임)
        <input name="thumbnail" type="url" defaultValue={v("thumbnail", post?.thumbnail)} placeholder="https://..." className={input} />
      </label>
      <label className={label}>
        본문 (Markdown)
        <span className="font-normal text-muted">
          소제목은 ## (h2), 하위 소제목은 ### (h3). 이미지는 ![이미지 설명](주소) 처럼 설명을 꼭 쓰세요.
        </span>
        <textarea name="content" rows={20} defaultValue={v("content", post?.content)} className={`${input} font-mono text-sm`} />
      </label>
      <label className="flex items-center gap-2 text-sm font-medium">
        <input name="published" type="checkbox" defaultChecked={published} className="size-4" />
        공개 (체크하면 사이트·sitemap·RSS 에 노출)
      </label>
      <button disabled={pending} className={`${button} self-start`}>
        {pending ? "저장 중…" : "저장"}
      </button>
    </form>
  );
}

export function DeleteButton({ id }: { id: string }) {
  return (
    <form action={deletePost.bind(null, id)}>
      <button
        className="text-sm text-red-600 underline dark:text-red-400"
        onClick={(e) => {
          if (!confirm("이 글을 삭제할까요? 되돌릴 수 없습니다.")) e.preventDefault();
        }}
      >
        글 삭제
      </button>
    </form>
  );
}
