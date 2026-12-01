"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isAdminEmail, requireAdmin } from "@/lib/auth";
import { IMAGE_HOSTS } from "@/lib/site";
import { imagesWithoutAlt, imageUrls, isAllowedImage, toSlug } from "@/lib/slug";
import { createAuthClient } from "@/lib/supabase";

export type FormState = { error: string; values: Record<string, string> } | null;

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const fail = { error: "이메일 또는 비밀번호가 올바르지 않습니다.", values: { email } };
  if (!isAdminEmail(email)) return fail;

  const supabase = await createAuthClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return fail;
  redirect("/admin");
}

export async function logout() {
  const supabase = await createAuthClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

export async function savePost(_: FormState, formData: FormData): Promise<FormState> {
  const supabase = await requireAdmin();

  const values: Record<string, string> = {};
  formData.forEach((v, k) => {
    if (typeof v === "string") values[k] = v;
  });
  const fail = (error: string): FormState => ({ error, values });

  const id = values.id || null;
  const title = (values.title ?? "").trim();
  const slug = toSlug(values.slug || title);
  const category = (values.category ?? "").trim();
  const excerpt = (values.excerpt ?? "").trim();
  const content = values.content ?? "";
  const thumbnail = (values.thumbnail ?? "").trim() || null;
  const tags = (values.tags ?? "").split(",").map((t) => t.trim()).filter(Boolean);
  const published = values.published === "on";

  if (!title) return fail("제목을 입력하세요.");
  if (!slug) return fail("slug를 만들 수 없습니다. 한글·영문·숫자가 들어간 제목이나 slug를 입력하세요.");
  if (!category) return fail("카테고리를 입력하세요.");
  if (/[/?#%\\]/.test(category)) return fail("카테고리에는 / ? # % \\ 를 쓸 수 없습니다.");
  if (published && !excerpt) return fail("공개하려면 요약을 입력하세요. 검색 결과 설명으로 쓰입니다.");

  const noAlt = imagesWithoutAlt(content);
  if (noAlt.length) return fail(`본문 이미지에 대체 텍스트(alt)가 없습니다. ![설명](주소) 형식으로 쓰세요: ${noAlt.join(", ")}`);
  const badImages = [thumbnail, ...imageUrls(content)].filter((u): u is string => !!u && !isAllowedImage(u, IMAGE_HOSTS));
  if (badImages.length)
    return fail(`허용되지 않은 이미지 주소입니다. https 주소이고 호스트가 IMAGE_HOSTS에 있어야 합니다: ${badImages.join(", ")}`);

  const row = { slug, title, excerpt, content, thumbnail, category, tags, published };
  const { data, error } = id
    ? await supabase.from("posts").update(row).eq("id", id).select("id")
    : await supabase.from("posts").insert(row).select("id");
  if (error) return fail(error.code === "23505" ? `이미 사용 중인 slug입니다: ${slug}` : `저장 실패: ${error.message}`);
  // RLS 에 막히면 오류 없이 0행이 돌아온다
  if (!data?.length) return fail("저장 권한이 없습니다. schema.sql 정책의 관리자 이메일을 확인하세요.");

  // 글 페이지·목록·카테고리·sitemap·RSS 를 모두 다시 생성 (바뀐 slug 의 옛 주소도 리다이렉트로 갱신)
  revalidatePath("/", "layout");
  redirect("/admin");
}

export async function deletePost(id: string) {
  const supabase = await requireAdmin();
  const { error } = await supabase.from("posts").delete().eq("id", id);
  if (error) throw error;
  revalidatePath("/", "layout");
  redirect("/admin");
}
