import { cache } from "react";
import { CATEGORIES } from "./site";
import { supabase } from "./supabase";

export type Post = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  thumbnail: string | null;
  category: string;
  tags: string[];
  published: boolean;
  created_at: string;
  updated_at: string;
};

export type PostSummary = Omit<Post, "content" | "published">;

// Supabase 오류는 일반 객체라 화면에 내용이 잘려 보인다. 코드와 메시지가 보이는 Error 로 바꾼다.
const dbError = (e: { code?: string; message: string; hint?: string | null }) =>
  new Error(`Supabase 오류 ${e.code ?? ""}: ${e.message}${e.hint ? ` (힌트: ${e.hint})` : ""}`);

const SUMMARY = "id, slug, title, excerpt, thumbnail, category, tags, created_at, updated_at";

// 오류는 던진다: ISR 재생성 중 DB가 실패하면 빈 목록/404 대신 기존 페이지가 유지된다.

// shortcut: Supabase 기본 응답 상한이 1000행이라 글이 1000개를 넘으면 sitemap에서 빠진다. 그때 range()로 페이지 조회.
export async function getPublishedPosts(limit?: number): Promise<PostSummary[]> {
  let query = supabase.from("posts").select(SUMMARY).eq("published", true).order("created_at", { ascending: false });
  if (limit) query = query.limit(limit);
  const { data, error } = await query;
  if (error) throw dbError(error);
  return data;
}

export async function getPostsByCategory(category: string): Promise<PostSummary[]> {
  const { data, error } = await supabase
    .from("posts")
    .select(SUMMARY)
    .eq("published", true)
    .eq("category", category)
    .order("created_at", { ascending: false });
  if (error) throw dbError(error);
  return data;
}

export type CategorySummary = { name: string; updatedAt: string; count: number };

// 공개 글이 있는 카테고리: 이름, 마지막 수정일, 글 수
export async function getCategories(): Promise<CategorySummary[]> {
  const { data, error } = await supabase.from("posts").select("category, updated_at").eq("published", true);
  if (error) throw dbError(error);
  const byName = new Map<string, CategorySummary>();
  for (const { category, updated_at } of data) {
    const c = byName.get(category) ?? { name: category, updatedAt: updated_at, count: 0 };
    c.count += 1;
    if (c.updatedAt < updated_at) c.updatedAt = updated_at;
    byName.set(category, c);
  }
  // CATEGORIES 에 정한 순서대로 (목록에 없는 이름은 뒤로)
  const order = (name: string) => {
    const i = CATEGORIES.findIndex((c) => c.name === name);
    return i === -1 ? CATEGORIES.length : i;
  };
  return [...byName.values()].sort((a, b) => order(a.name) - order(b.name));
}

// generateMetadata 와 페이지가 같은 요청에서 한 번만 조회하도록 cache
export const getPost = cache(async (slug: string): Promise<Post | null> => {
  const { data, error } = await supabase.from("posts").select("*").eq("slug", slug).eq("published", true).maybeSingle();
  if (error) throw dbError(error);
  return data;
});

// 예전 slug 로 들어온 경우 현재 공개 글의 slug
export async function getRedirectSlug(oldSlug: string): Promise<string | null> {
  const { data, error } = await supabase.from("slug_redirects").select("post_id").eq("old_slug", oldSlug).maybeSingle();
  if (error) throw dbError(error);
  if (!data) return null;
  const { data: post, error: postError } = await supabase
    .from("posts")
    .select("slug")
    .eq("id", data.post_id)
    .eq("published", true)
    .maybeSingle();
  if (postError) throw dbError(postError);
  return post?.slug ?? null;
}
