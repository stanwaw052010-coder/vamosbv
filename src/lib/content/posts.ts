import "server-only";
import { cache } from "react";
import { and, desc, eq, lte } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import { hasTranslation, tr, type Locale } from "@/lib/i18n/config";

export type PostSummary = { id: number; slug: string; title: string; excerpt: string; topic: string; cover: string; readingMinutes: number; publishedAt: Date; isDemo: boolean };

const coverUrl = (p: { slug: string; coverImage: string | null; cover: unknown }, view = 1) => p.coverImage || (p.cover ? `/demo/posts/${p.slug}/${view}.svg` : "/brand/cover.svg");

const published = () =>
  db
    .select()
    .from(s.posts)
    .where(and(eq(s.posts.status, "published"), lte(s.posts.publishedAt, new Date())))
    .orderBy(desc(s.posts.publishedAt))
    .all();

export const getPosts = cache(async (locale: Locale, limit?: number): Promise<PostSummary[]> => {
  const rows = await published();
  return rows.slice(0, limit ?? rows.length).map((p) => ({
    id: p.id,
    slug: p.slug,
    title: tr(p.title, locale),
    excerpt: tr(p.excerpt, locale),
    topic: p.topic,
    cover: coverUrl(p),
    readingMinutes: p.readingMinutes,
    publishedAt: p.publishedAt,
    isDemo: p.isDemo,
  }));
});

export const getPost = cache(async (locale: Locale, slug: string) => {
  const p = await db.select().from(s.posts).where(and(eq(s.posts.slug, slug), eq(s.posts.status, "published"))).get();
  if (!p) return null;
  return {
    id: p.id,
    slug: p.slug,
    title: tr(p.title, locale),
    excerpt: tr(p.excerpt, locale),
    body: tr(p.body, locale),
    translated: hasTranslation(p.body, locale),
    topic: p.topic,
    cover: coverUrl(p, 2),
    coverAlt: coverUrl(p, 1),
    readingMinutes: p.readingMinutes,
    publishedAt: p.publishedAt,
    updatedAt: p.updatedAt,
    isDemo: p.isDemo,
  };
});
