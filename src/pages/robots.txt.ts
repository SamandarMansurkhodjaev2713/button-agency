/**
 * robots.txt — everything public is crawlable, including search and AI-answer crawlers
 * (Googlebot, Bingbot, OAI-SearchBot, ChatGPT-User, PerplexityBot, Claude-SearchBot …).
 *
 * Note: crawlers only read robots.txt at the host root. While the site lives under a GitHub Pages
 * project path (/button-agency/) this file is informative only; it becomes effective once the site
 * moves to its own domain (BASE_PATH=/). Training-only crawlers are a business decision — see
 * docs/data-request.md; by default they are allowed, because the agency wants to be cited.
 */
import type { APIRoute } from 'astro';
import { abs, url } from '~/i18n/locales';

const searchAndAnswerBots = [
  'Googlebot',
  'Bingbot',
  'YandexBot',
  'DuckDuckBot',
  'Applebot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'PerplexityBot',
  'Perplexity-User',
  'Claude-SearchBot',
  'Claude-User',
  'GoogleOther',
  'Google-Extended',
  'GPTBot',
  'ClaudeBot',
  'CCBot',
  'meta-externalagent',
];

export const GET: APIRoute = ({ site }) => {
  const base = url('/');
  const lines = [
    '# BUTTON — marketing agency in Tashkent',
    '# Public pages may be crawled, indexed, cited and summarised. Lead form endpoints are not pages.',
    '',
    ...searchAndAnswerBots.flatMap((ua) => [`User-agent: ${ua}`, `Allow: ${base}`, '']),
    'User-agent: *',
    `Allow: ${base}`,
    '',
    `Sitemap: ${abs(url('/sitemap.xml'), site!)}`,
    '',
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
