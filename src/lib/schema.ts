/**
 * Schema.org JSON-LD builders. One connected @graph per page:
 * Organization/LocalBusiness ⇄ WebSite ⇄ WebPage ⇄ (Service | Article | FAQPage | ItemList | BreadcrumbList).
 * Entities reference each other by stable @id so search engines and LLMs resolve one BUTTON entity
 * across every page and language.
 */
import { company } from '~/config/site';
import type { Locale } from '~/i18n/locales';
import { localeMeta, url } from '~/i18n/locales';

export type Crumb = { name: string; href: string };

export const ids = (site: URL) => {
  const root = new URL(url('/'), site).href;
  return {
    root,
    org: `${root}#organization`,
    website: `${root}#website`,
    logo: `${root}#logo`,
  };
};

const priceRange: Record<Locale, string> = { ru: 'от $1 200', uz: '$1 200 dan', en: 'from $1,200' };

export function organization(lang: Locale, site: URL, services: { name: string; url: string }[] = []) {
  const id = ids(site);
  const a = company.address;
  const node: Record<string, unknown> = {
    '@type': ['LocalBusiness', 'ProfessionalService'],
    '@id': id.org,
    name: company.name,
    alternateName: company.alternateNames,
    url: id.root,
    logo: {
      '@type': 'ImageObject',
      '@id': id.logo,
      url: new URL(url('/assets/logo-square.png'), site).href,
      width: 512,
      height: 512,
      caption: 'BUTTON',
    },
    image: new URL(url('/og.png'), site).href,
    description:
      lang === 'ru'
        ? 'BUTTON — маркетинговое агентство полного цикла в Ташкенте: стратегия и брендинг, SMM, таргетированная и контекстная реклама, видеопродакшн.'
        : lang === 'uz'
          ? 'BUTTON — Toshkentdagi to‘liq siklli marketing agentligi: strategiya va brending, SMM, target va kontekstli reklama, video prodakshn.'
          : 'BUTTON is a full-service marketing agency in Tashkent: strategy and branding, social media, targeted and search advertising, video production.',
    slogan: lang === 'ru' ? 'Маркетинг с характером.' : lang === 'uz' ? 'O‘ziga xos marketing.' : 'Marketing with character.',
    foundingDate: String(company.foundingYear),
    telephone: company.tel,
    priceRange: priceRange[lang],
    address: {
      '@type': 'PostalAddress',
      streetAddress: a.street[lang],
      addressLocality: a.city[lang],
      addressRegion: a.district[lang],
      addressCountry: a.countryCode,
      ...(a.postalCode ? { postalCode: a.postalCode } : {}),
    },
    ...(a.geo ? { geo: { '@type': 'GeoCoordinates', latitude: a.geo.lat, longitude: a.geo.lng } } : {}),
    ...(company.email ? { email: company.email } : {}),
    ...(company.legalName ? { legalName: company.legalName } : {}),
    areaServed: [
      { '@type': 'City', name: a.city[lang], containedInPlace: { '@type': 'Country', name: a.country[lang] } },
      { '@type': 'Country', name: a.country[lang] },
    ],
    numberOfEmployees: { '@type': 'QuantitativeValue', minValue: 40 },
    knowsLanguage: ['ru', 'uz', 'en'],
    knowsAbout: [
      'Marketing strategy',
      'Branding',
      'Social media marketing',
      'Targeted advertising',
      'Meta Ads',
      'Search advertising',
      'Lead generation',
      'Video production',
      'Content marketing',
      'Influencer marketing',
    ],
    contactPoint: [
      {
        '@type': 'ContactPoint',
        telephone: company.tel,
        contactType: 'sales',
        areaServed: ['UZ'],
        availableLanguage: ['Russian', 'Uzbek', 'English'],
      },
    ],
    sameAs: company.sameAs,
  };
  if (services.length) {
    node.hasOfferCatalog = {
      '@type': 'OfferCatalog',
      name: lang === 'ru' ? 'Услуги BUTTON' : lang === 'uz' ? 'BUTTON xizmatlari' : 'BUTTON services',
      itemListElement: services.map((s) => ({
        '@type': 'Offer',
        itemOffered: { '@type': 'Service', name: s.name, url: s.url },
      })),
    };
  }
  return node;
}

export function website(site: URL) {
  const id = ids(site);
  return {
    '@type': 'WebSite',
    '@id': id.website,
    url: id.root,
    name: 'BUTTON',
    alternateName: company.alternateNames,
    inLanguage: ['ru', 'uz', 'en'],
    publisher: { '@id': id.org },
  };
}

export function webPage(opts: {
  site: URL;
  lang: Locale;
  type?: string;
  url: string;
  name: string;
  description: string;
  image?: string;
  breadcrumbId?: string;
  dateModified?: string | null;
  datePublished?: string | null;
  about?: string;
  mainEntity?: string;
}) {
  const id = ids(opts.site);
  return {
    '@type': opts.type ?? 'WebPage',
    '@id': `${opts.url}#webpage`,
    url: opts.url,
    name: opts.name,
    description: opts.description,
    inLanguage: localeMeta[opts.lang].hreflang,
    isPartOf: { '@id': id.website },
    about: { '@id': opts.about ?? id.org },
    publisher: { '@id': id.org },
    ...(opts.image ? { primaryImageOfPage: { '@type': 'ImageObject', url: opts.image } } : {}),
    ...(opts.breadcrumbId ? { breadcrumb: { '@id': opts.breadcrumbId } } : {}),
    ...(opts.datePublished ? { datePublished: opts.datePublished } : {}),
    ...(opts.dateModified ? { dateModified: opts.dateModified } : {}),
    ...(opts.mainEntity ? { mainEntity: { '@id': opts.mainEntity } } : {}),
  };
}

export function breadcrumbs(pageUrl: string, crumbs: Crumb[], site: URL) {
  return {
    '@type': 'BreadcrumbList',
    '@id': `${pageUrl}#breadcrumb`,
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: new URL(c.href, site).href,
    })),
  };
}

export function service(opts: {
  site: URL;
  lang: Locale;
  url: string;
  name: string;
  serviceType: string;
  description: string;
  includes: string[];
}) {
  const id = ids(opts.site);
  const a = company.address;
  return {
    '@type': 'Service',
    '@id': `${opts.url}#service`,
    name: opts.name,
    serviceType: opts.serviceType,
    description: opts.description,
    url: opts.url,
    inLanguage: localeMeta[opts.lang].hreflang,
    provider: { '@id': id.org },
    areaServed: [
      { '@type': 'City', name: a.city[opts.lang] },
      { '@type': 'Country', name: a.country[opts.lang] },
    ],
    availableLanguage: ['ru', 'uz'],
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: opts.name,
      itemListElement: opts.includes.map((n) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: n } })),
    },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'USD',
      priceSpecification: { '@type': 'PriceSpecification', minPrice: 1200, priceCurrency: 'USD' },
      availability: 'https://schema.org/InStock',
      seller: { '@id': id.org },
    },
  };
}

export function faqPage(pageUrl: string, faq: { q: string; a: string }[], lang: Locale) {
  return {
    '@type': 'FAQPage',
    '@id': `${pageUrl}#faq`,
    inLanguage: localeMeta[lang].hreflang,
    mainEntity: faq.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}

export function itemList(pageUrl: string, items: { name: string; url: string }[]) {
  return {
    '@type': 'ItemList',
    '@id': `${pageUrl}#list`,
    numberOfItems: items.length,
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, url: it.url })),
  };
}

export function article(opts: {
  site: URL;
  lang: Locale;
  url: string;
  type?: 'Article' | 'BlogPosting';
  headline: string;
  description: string;
  image: string;
  datePublished: string;
  dateModified?: string | null;
  section?: string;
  keywords?: string[];
  words?: number;
  about?: Record<string, unknown>[];
  mentions?: Record<string, unknown>[];
  authorName: string;
}) {
  const id = ids(opts.site);
  return {
    '@type': opts.type ?? 'Article',
    '@id': `${opts.url}#article`,
    headline: opts.headline.slice(0, 110),
    description: opts.description,
    image: [opts.image],
    datePublished: opts.datePublished,
    dateModified: opts.dateModified ?? opts.datePublished,
    inLanguage: localeMeta[opts.lang].hreflang,
    mainEntityOfPage: { '@id': `${opts.url}#webpage` },
    author: { '@type': 'Organization', '@id': id.org, name: opts.authorName, url: id.root },
    publisher: { '@id': id.org },
    ...(opts.section ? { articleSection: opts.section } : {}),
    ...(opts.keywords ? { keywords: opts.keywords.join(', ') } : {}),
    ...(opts.words ? { wordCount: opts.words } : {}),
    ...(opts.about ? { about: opts.about } : {}),
    ...(opts.mentions ? { mentions: opts.mentions } : {}),
  };
}

export function videoObject(v: { name: string; description: string; poster: string; src: string; uploadDate: string; duration?: string }, site: URL) {
  return {
    '@type': 'VideoObject',
    name: v.name,
    description: v.description,
    thumbnailUrl: [new URL(url(v.poster), site).href],
    contentUrl: new URL(url(v.src), site).href,
    uploadDate: v.uploadDate,
    ...(v.duration ? { duration: v.duration } : {}),
    publisher: { '@id': ids(site).org },
  };
}

export const graph = (...nodes: (Record<string, unknown> | null | undefined | false)[]) => ({
  '@context': 'https://schema.org',
  '@graph': nodes.filter(Boolean),
});
