/**
 * Public company data — the single source for NAP (name, address, phone), socials, and
 * integration IDs. Keep this identical to Google Business Profile, Instagram, Telegram and
 * any directory listings (NAP consistency is a local-ranking and AI-entity signal).
 *
 * Fields marked VERIFY are agency-published claims that must be confirmed before launch
 * (see docs/data-request.md).
 */
export const company = {
  name: 'BUTTON',
  legalName: undefined as string | undefined, // TODO(team): legal entity name (ООО …)
  alternateNames: ['BUTTON Agency', 'button agency', 'Button Marketing Agency'],
  foundingYear: 2019, // VERIFY
  facts: {
    projects: '700+', // VERIFY
    team: '40+', // VERIFY
    years: 7, // VERIFY (derived from founding year on the agency site)
  },
  phone: '+998 98 700 80 04',
  tel: '+998987008004',
  email: undefined as string | undefined, // TODO(team): public e-mail
  telegram: { handle: '@Sardor_ButtonAgency', url: 'https://t.me/Sardor_ButtonAgency' },
  instagram: { handle: '@buttonagency', url: 'https://www.instagram.com/buttonagency/' },
  /** Other official profiles once they exist: LinkedIn, Facebook, YouTube, Google Business Profile, Yandex Maps, 2GIS. */
  sameAs: ['https://www.instagram.com/buttonagency/', 'https://t.me/Sardor_ButtonAgency'] as string[],
  address: {
    street: { ru: 'ул. Султанали Машхади, 75', uz: 'Sultonali Mashhadi ko‘chasi, 75', en: '75 Sultonali Mashhadi Street' },
    district: { ru: 'Яшнабадский район', uz: 'Yashnobod tumani', en: 'Yashnobod district' },
    city: { ru: 'Ташкент', uz: 'Toshkent', en: 'Tashkent' },
    country: { ru: 'Узбекистан', uz: 'O‘zbekiston', en: 'Uzbekistan' },
    countryCode: 'UZ',
    postalCode: undefined as string | undefined, // TODO(team)
    /** TODO(team): exact office coordinates (≥ 5 decimals) from Google Maps pin. */
    geo: undefined as { lat: number; lng: number } | undefined,
  },
  /** TODO(team): real opening hours. Left empty on purpose — never publish guessed hours. */
  openingHours: undefined as string | undefined,
  priceFrom: '$1 200', // VERIFY — from the consultation landing
  areaServed: ['Tashkent', 'Uzbekistan', 'CIS'],
};

/**
 * Lead delivery. The endpoint is the agency's existing Cloudflare Worker (also used by /brief/).
 * Contract (do not change without updating the worker):
 *   POST JSON { name, phone, industry, company, agency_status, consent: true, startedAt, website: '' }
 *   header Idempotency-Key
 *   → { success: true, saved: true, leadId, created }
 * On any failure the form falls back to a prepared Telegram message, so no enquiry is lost.
 */
export const leads = {
  endpoint: 'https://button-brief-leads.sam4k27.workers.dev/api/brief',
  /**
   * Fallback on the production domain: the hosting's own handler (same origin, no CORS), the
   * previous site's /api/lead.php, which posts to the agency's Telegram chat. It is called only
   * when the worker could not take the lead, so the chat never receives one twice.
   * Contract: POST JSON { form_id, name, contact, niche, goalLabel, message, lang, page, ref, website: '' }
   *   → { ok: true }
   * The worker's allowed origins (BRIEF_ORIGIN, comma-separated) include the domain and GitHub Pages.
   */
  hostEndpoint: '/api/lead.php',
};

/**
 * Analytics & verification. Leave empty until the IDs exist — nothing loads while empty.
 * Every successful lead pushes `generate_lead` to dataLayer and fires Meta `Lead` / Yandex goal.
 */
export const analytics = {
  gtmId: '', // e.g. GTM-XXXXXXX (recommended: route GA4, Ads and Meta through GTM)
  ga4Id: '', // e.g. G-XXXXXXXXXX (only if GTM is not used)
  /** Google Ads tag carried over from the previous button-marketing-agency.uz site (running campaigns) */
  googleAdsId: 'AW-18526588197',
  /** Meta pixels carried over from the previous site — both fired PageView and Lead there */
  metaPixelIds: ['2073562673502555', '1115701161209061'],
  yandexMetrikaId: '', // e.g. 12345678
  /** Tags load only on this host, so local builds, previews and the GitHub Pages copy never send data */
  host: 'button-marketing-agency.uz',
  verification: {
    google: '', // Search Console HTML-tag token (only needed for URL-prefix properties)
    bing: '', // Bing Webmaster msvalidate.01
    yandex: '', // yandex-verification
  },
};

/** IndexNow key — the matching file is public/<key>.txt */
export const indexNowKey = '7b3e1f0c9a2d4e8b8f6a5c1d2e3f4a5b';
