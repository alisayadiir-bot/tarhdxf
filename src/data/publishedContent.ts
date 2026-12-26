import { COREL_SETTINGS_ID, extras } from "./corelCourses";
import { cache } from "react";
import { BLOG_POSTS } from "./blogPosts";
import { DEFAULT_PAYMENT_SETTINGS } from "./mockData";
import type { BlogPost, CustomPage } from "@/types";
import { mergeLearningPosts } from "./learningPosts";

async function publicRows(table: string, params: Record<string, string>) {
  const { supabaseUrl, supabaseAnonKey } = DEFAULT_PAYMENT_SETTINGS;
  if (!supabaseUrl || !supabaseAnonKey) throw new Error("Missing public configuration");
  const rows: Record<string, unknown>[] = [];
  for (let offset = 0; ; offset += 100) {
    const url = new URL(`/rest/v1/${table}`, supabaseUrl);
    url.search = new URLSearchParams({ ...params, limit: "100", offset: String(offset) }).toString();
    const response = await fetch(url, {
      headers: { apikey: supabaseAnonKey }, cache: "force-cache", signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error(`${table} returned HTTP ${response.status}`);
    const batch = await response.json() as Record<string, unknown>[];
    if (!Array.isArray(batch)) throw new Error(`Invalid ${table} response`);
    rows.push(...batch);
    if (batch.length < 100) return rows;
  }
}

export const getPublishedBlogPosts = cache(async (): Promise<BlogPost[]> => {
  try {
    const rows = await publicRows("blog_posts", { select: "slug,data", order: "slug.asc" });
    const posts = new Map(BLOG_POSTS.map((post) => [post.slug, post]));
    for (const row of rows) {
      const post = row.data as BlogPost;
      if (typeof row.slug !== "string" || !post || post.slug !== row.slug ||
          !/^[a-z0-9][a-z0-9-]*$/.test(post.slug) || typeof post.title !== "string" ||
          typeof post.seoTitle !== "string" || !Array.isArray(post.sections) ||
          !Array.isArray(post.keywords) || !Array.isArray(post.relatedProductSlugs)) continue;
      posts.set(post.slug, post);
    }
    return mergeLearningPosts([...posts.values()]).filter((post) => !post.hidden);
  } catch (error) {
    if (process.env.GITHUB_ACTIONS === "true") throw error;
    return mergeLearningPosts(BLOG_POSTS).filter((post) => !post.hidden);
  }
});

export const getPublishedCustomPages = cache(async (): Promise<CustomPage[]> => {
  try {
    const rows = await publicRows("settings", { select: "data", id: "eq.custom_pages" });
    const pages = (rows[0]?.data as { pages?: CustomPage[] } | undefined)?.pages;
    if (!Array.isArray(pages)) return [];
    return pages.filter((page) => page.enabled && typeof page.title === "string" &&
      typeof page.content === "string" && typeof page.slug === "string" &&
      /^[\p{L}\p{N}][\p{L}\p{N}-]*$/u.test(page.slug));
  } catch (error) {
    if (process.env.GITHUB_ACTIONS === "true") throw error;
    return [];
  }
});

export const getPublishedCorel = cache(async () => {
  try {
    const rows = await publicRows("settings", { select: "data", id: "eq." + COREL_SETTINGS_ID });
    return extras(rows[0]?.data as Parameters<typeof extras>[0]);
  } catch (error) {
    if (process.env.GITHUB_ACTIONS === "true") throw error;
    return extras();
  }
});
