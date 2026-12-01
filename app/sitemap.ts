import type { MetadataRoute } from "next";
import { getCategories, getPublishedPosts } from "@/lib/posts";
import { absoluteUrl, categoryPath, postPath } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, categories] = await Promise.all([getPublishedPosts(), getCategories()]);
  const latest = posts.reduce<string | undefined>((max, p) => (!max || p.updated_at > max ? p.updated_at : max), undefined);

  return [
    { url: absoluteUrl("/"), lastModified: latest },
    ...categories.map((c) => ({ url: absoluteUrl(categoryPath(c.name)), lastModified: c.updatedAt })),
    ...posts.map((p) => ({
      url: absoluteUrl(postPath(p.slug)),
      lastModified: p.updated_at,
      images: p.thumbnail ? [absoluteUrl(p.thumbnail)] : undefined,
    })),
  ];
}
