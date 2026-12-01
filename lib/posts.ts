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

const SUMMARY = "id, slug, title, excerpt, thumbnail, category, tags, created_at, updated_at";

// 오류는 던진다: ISR 재생성 중 DB가 실패하면 빈 목록/404 대신 기존 페이지가 유지된다.

// shortcut: Supabase 기본 응답 상한이 1000행이라 글이 1000개를 넘으면 sitemap에서 빠진다. 그때 range()로 페이지 조회.
export async function getPublishedPosts(limit?: number): Promise<PostSummary[]> {
  let query = supabase.from("posts").select(SUMMARY).eq("published", true).order("created_at", { ascending: false });
  if (limit) query = query.limit(limit);
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function getPostsByCategory(category: string): Promise<PostSummary[]> {
  const { data, error } = await supabase
    .from("posts")
    .select(SUMMARY)
    .eq("published", true)
    .eq("category", category)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

// 카테고리 이름과 그 카테고리의 마지막 수정일
export async function getCategories(): Promise<{ name: string; updatedAt: string }[]> {
  const { data, error } = await supabase.from("posts").select("category, updated_at").eq("published", true);
  if (error) throw error;
  const latest = new Map<string, string>();
  for (const { category, updated_at } of data) {
    if (!latest.has(category) || latest.get(category)! < updated_at) latest.set(category, updated_at);
  }
  // CATEGORIES 에 정한 순서대로 (목록에 없는 이름은 뒤로)
  const order = (name: string) => {
    const i = CATEGORIES.findIndex((c) => c.name === name);
    return i === -1 ? CATEGORIES.length : i;
  };
  return [...latest].map(([name, updatedAt]) => ({ name, updatedAt })).sort((a, b) => order(a.name) - order(b.name));
}

// generateMetadata 와 페이지가 같은 요청에서 한 번만 조회하도록 cache
export const getPost = cache(async (slug: string): Promise<Post | null> => {
  const { data, error } = await supabase.from("posts").select("*").eq("slug", slug).eq("published", true).maybeSingle();
  if (error) throw error;
  return data;
});

// 예전 slug 로 들어온 경우 현재 공개 글의 slug
export async function getRedirectSlug(oldSlug: string): Promise<string | null> {
  const { data, error } = await supabase.from("slug_redirects").select("post_id").eq("old_slug", oldSlug).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const { data: post, error: postError } = await supabase
    .from("posts")
    .select("slug")
    .eq("id", data.post_id)
    .eq("published", true)
    .maybeSingle();
  if (postError) throw postError;
  return post?.slug ?? null;
}
