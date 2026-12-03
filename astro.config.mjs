// @ts-check
import { defineConfig } from 'astro/config';

/**
 * Deployment target is configurable so the same source can ship to
 *  - GitHub Pages project URL (default):  https://samandarmansurkhodjaev2713.github.io/button-agency/
 *  - the production domain later:         SITE_URL=https://button-marketing-agency.uz BASE_PATH=/
 */
const SITE_URL = process.env.SITE_URL ?? 'https://samandarmansurkhodjaev2713.github.io';
const BASE_PATH = process.env.BASE_PATH ?? '/button-agency';

export default defineConfig({
  site: SITE_URL,
  base: BASE_PATH,
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'always' },
  compressHTML: true,
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  devToolbar: { enabled: false },
});
