#!/usr/bin/env node
/**
 * Writes docs/keyword-map.md (target queries per page and language) from dist/site-index.json.
 * The source of truth is each page's `keywords` front-matter; this is the human-readable view.
 *   npm run build && node scripts/keyword-map.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const idx = JSON.parse(readFileSync(resolve(root, 'dist/site-index.json'), 'utf8'));
const out = [
  '# Карта ключевых запросов',
  '',
  'Сгенерировано из `dist/site-index.json` (`node scripts/keyword-map.mjs`). Источник — поле `keywords` в markdown-файлах страниц. У каждой страницы своя основная группа запросов. Общий запрос «маркетинговое агентство в Ташкенте» закреплён за главной и страницей «Маркетинг полного цикла»: главная — брендовая точка входа, услуга — коммерческий ответ с ценой и условиями. Следите в Search Console, какая из них ранжируется, и усиливайте внутренние ссылки на неё.',
  '',
  '«О нас» и «Контакты» закрывают брендовые запросы: «BUTTON агентство», «button agency Ташкент», «контакты BUTTON».',
  '',
];
for (const p of idx.pages.filter((p) => p.keywords)) {
  out.push(`## ${p.meta.ru.h1}`, '', `\`${p.path}\` · ${p.kind}`, '');
  for (const l of idx.locales) out.push(`- **${l.toUpperCase()}:** ${p.keywords[l].join(' · ')}`);
  out.push('');
}
writeFileSync(resolve(root, 'docs/keyword-map.md'), out.join('\n'));
console.log('✓ docs/keyword-map.md');
