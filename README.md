# BUTTON — сайт маркетингового агентства

Статический сайт на Astro (SSG) на трёх языках: русский (основной), узбекский (латиница), английский. Весь контент лежит в HTML на момент загрузки — для поисковиков и ИИ-систем не нужен JavaScript.

Сейчас сайт публикуется на https://samandarmansurkhodjaev2713.github.io/button-agency/

## Быстрый старт

```bash
npm ci
npm run dev        # http://localhost:4321/button-agency/
npm run build      # сборка в dist/
npm run test:seo   # технический SEO-аудит собранного сайта
```

Node ≥ 22.12.

## Структура

| Путь | Что там |
|---|---|
| `src/content/<коллекция>/<язык>/<slug>.md` | Услуги, отрасли, кейсы, статьи. Схема и ограничения — `src/content.config.ts` (сборка падает, если не хватает FAQ или title длиннее 62 символов) |
| `src/i18n/ui.ts` | Все интерфейсные тексты и тексты статичных страниц на трёх языках |
| `src/config/site.ts` | NAP (название, адрес, телефон), соцсети, ID аналитики, эндпоинт заявок, ключ IndexNow — **единственный источник** этих данных |
| `src/config/clients.ts` | Стена логотипов клиентов |
| `src/lib/schema.ts` | JSON-LD: LocalBusiness, WebSite, WebPage, Service, Article/BlogPosting, FAQPage, BreadcrumbList, ItemList, VideoObject |
| `src/lib/routes.ts` | Реестр всех URL — из него строятся sitemap, llms.txt, site-index.json |
| `src/pages/[lang]/…` | Шаблоны страниц |
| `src/scripts/attention.ts` | WebGL-фон hero («карта внимания») |
| `docs/` | Гайд по контенту, запрос данных у команды, дизайн-концепция, карта запросов |

## Как добавить страницу

Создайте markdown-файл в каждом из трёх языков с одинаковым именем, например `src/content/services/{ru,uz,en}/seo.md`. Страница появится в навигации, sitemap, llms.txt и site-index.json автоматически. Страница генерируется, только если есть все три перевода. Перед написанием текстов прочитайте `docs/content-guide.md`: **никаких выдуманных фактов, цифр и отзывов.**

## SEO и ИИ-видимость

- `sitemap.xml` с hreflang и lastmod из git, `robots.txt` (разрешены поисковые и ИИ-краулеры), canonical и hreflang на каждой странице, x-default — страница выбора языка.
- `llms.txt`, `llms-full.txt` — карта и полный текст сайта для ИИ-систем.
- `site-index.json` — машиночитаемый индекс для AI Visibility Agent: все URL, мета, ключевые запросы, FAQ, NAP и список неподтверждённых утверждений. Версия формата — `schemaVersion`.
- RSS статей: `/{ru,uz,en}/insights/rss.xml`.
- `scripts/audit-seo.mjs` проверяет title/description (длина и уникальность), один H1, self-canonical, взаимность hreflang, JSON-LD, битые внутренние ссылки, alt, соответствие sitemap. Запускается в CI и валит сборку при ошибке.

## Деплой

`.github/workflows/deploy.yml`: при пуше в `main` — сборка → SEO-аудит → готовый сайт коммитится в ветку `gh-pages`, откуда его раздаёт GitHub Pages (**Pages → Source → Deploy from a branch → gh-pages**). Исходники живут в `main`, ветку `gh-pages` руками не трогать. Откат — `git revert` последнего коммита в `gh-pages`.

Переезд на свой домен: задайте переменные репозитория `SITE_URL=https://домен` и `BASE_PATH=/`, добавьте `public/CNAME`. После переезда включите `INDEXNOW=true` — тогда изменённые страницы будут отправляться в IndexNow после каждого деплоя.

## Прочие скрипты

```bash
npm run assets                   # перерисовать OG-картинки, логотип и иконки (нужен Chromium)
node scripts/keyword-map.mjs     # обновить docs/keyword-map.md после сборки
node scripts/indexnow.mjs --dry-run
```

## Права

BUTTON и материалы клиентов принадлежат их владельцам. Публикация не даёт лицензии на повторное использование.
