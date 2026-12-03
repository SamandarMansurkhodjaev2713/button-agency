/**
 * Content collections — the single source of truth for every indexable page body.
 *
 * Every entry lives at  src/content/<collection>/<locale>/<slug>.md
 * so adding a service / industry / case / article is "add one markdown file per language".
 * The schemas below are strict on purpose: a missing FAQ or an over-long title fails the build
 * instead of silently shipping a weak page.
 */
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const locale = z.enum(['ru', 'uz', 'en']);
const slug = z.string().regex(/^[a-z0-9-]+$/, 'kebab-case latin slug');

const seo = {
  /** <title> without the " — BUTTON" suffix. Keep it short and query-led. */
  title: z.string().min(10).max(62),
  /** meta description — written for humans, 110–165 chars. */
  description: z.string().min(90).max(170),
  /** Visible H1. May differ from <title>. */
  h1: z.string().min(4).max(90),
  /** Internal keyword map for this page (never rendered as meta keywords). */
  keywords: z.array(z.string()).min(2).max(14),
};

const faq = z
  .array(z.object({ q: z.string().min(8), a: z.string().min(40) }))
  .min(3)
  .max(9);

const titled = z.object({ title: z.string().min(2), text: z.string().min(20) });

const services = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/services' }),
  schema: z.object({
    ...seo,
    order: z.number().int(),
    /** Short name used in navigation, cards and breadcrumbs. */
    navTitle: z.string().max(40),
    kicker: z.string().max(60),
    /** Answer-first opening: what it is, who it is for, what changes. 2–3 sentences. */
    lead: z.string().min(120).max(420),
    /** One-liner for cards (≤ 130 chars). */
    summary: z.string().max(130),
    /** schema.org serviceType, in the page language. */
    serviceType: z.string(),
    facts: z.array(z.object({ label: z.string(), value: z.string() })).min(3).max(6),
    includes: z.array(titled).min(4).max(9),
    fit: z.array(z.string().min(10)).min(3).max(7),
    process: z.array(titled).min(3).max(6),
    results: z.array(z.string().min(8)).min(3).max(7),
    cooperation: z.array(titled).min(2).max(5),
    faq,
    relatedCases: z.array(slug).default([]),
    relatedServices: z.array(slug).default([]),
    relatedIndustries: z.array(slug).default([]),
  }),
});

const industries = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/industries' }),
  schema: z.object({
    ...seo,
    order: z.number().int(),
    navTitle: z.string().max(40),
    kicker: z.string().max(60),
    lead: z.string().min(120).max(420),
    summary: z.string().max(130),
    challenges: z.array(titled).min(3).max(6),
    approach: z.array(titled).min(3).max(6),
    kpis: z.array(z.string().min(4)).min(3).max(8),
    services: z.array(slug).min(2),
    faq,
    relatedCases: z.array(slug).default([]),
    /** File names (without extension) from public/assets/logos — only brands from this industry. */
    logos: z.array(z.string()).default([]),
  }),
});

const cases = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/cases' }),
  schema: z.object({
    ...seo,
    order: z.number().int(),
    client: z.string(),
    /** Visual world of the poster: see src/components/case/CaseArt.astro */
    art: z.enum(['tenge', 'cinema', 'dreamland', 'west', 'bank']),
    category: z.string().max(60),
    year: z.string().optional(),
    industry: slug,
    services: z.array(slug).min(1),
    summary: z.string().max(140),
    /** The headline metric shown on cards. */
    metric: z.object({ value: z.string(), label: z.string() }),
    stats: z.array(z.object({ value: z.string(), label: z.string() })).min(1).max(4),
    task: z.string().min(60),
    approach: z.string().min(60),
    result: z.string().min(40),
    source: z.object({ url: z.url(), label: z.string() }),
    logo: z.string().optional(),
    image: z.string().optional(),
    gallery: z.array(z.object({ src: z.string(), alt: z.string(), w: z.number(), h: z.number() })).default([]),
    /** When the team uploads a case film, fill this and VideoObject markup is emitted automatically. */
    video: z
      .object({
        src: z.string(),
        poster: z.string(),
        name: z.string(),
        description: z.string(),
        uploadDate: z.string(),
        duration: z.string().optional(),
      })
      .optional(),
    published: z.coerce.date(),
    updated: z.coerce.date().optional(),
  }),
});

const insights = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/insights' }),
  schema: z.object({
    ...seo,
    lead: z.string().min(120).max(480),
    category: z.string().max(40),
    published: z.coerce.date(),
    updated: z.coerce.date().optional(),
    /** Until real authors are provided, articles are signed by the agency. */
    author: z.string().default('BUTTON'),
    takeaways: z.array(z.string().min(20)).min(3).max(6),
    faq: faq.optional(),
    relatedServices: z.array(slug).default([]),
    relatedCases: z.array(slug).default([]),
    cover: z.enum(['grid', 'orbit', 'stack', 'wave']).default('grid'),
  }),
});

export const collections = { services, industries, cases, insights };
export { locale };
