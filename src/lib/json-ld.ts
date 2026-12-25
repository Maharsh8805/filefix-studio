import { SITE_NAME, SITE_URL } from '@/config/site';
import { absoluteUrl } from './metadata';

export type JsonLdObject = Record<string, unknown>;
export type Crumb = { name: string; path: string };

const context = 'https://schema.org';

export function organizationJsonLd(): JsonLdObject {
  return {
    '@context': context,
    '@type': 'Organization',
    name: SITE_NAME,
    url: absoluteUrl('/'),
    logo: absoluteUrl('/icon-512.png'),
  };
}

export function websiteJsonLd(): JsonLdObject {
  return { '@context': context, '@type': 'WebSite', name: SITE_NAME, url: absoluteUrl('/') };
}

type PageInfo = { name: string; description: string; path: string };

export function articleJsonLd(article: PageInfo): JsonLdObject {
  return {
    '@context': context,
    '@type': 'Article',
    headline: article.name,
    description: article.description,
    mainEntityOfPage: absoluteUrl(article.path),
    author: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
    publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
  };
}

export function webApplicationJsonLd(app: PageInfo): JsonLdObject {
  return {
    '@context': context,
    '@type': 'WebApplication',
    name: app.name,
    description: app.description,
    url: absoluteUrl(app.path),
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
  };
}

export function faqJsonLd(faqs: { question: string; answer: string }[]): JsonLdObject {
  return {
    '@context': context,
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: { '@type': 'Answer', text: faq.answer },
    })),
  };
}

export function breadcrumbJsonLd(crumbs: Crumb[]): JsonLdObject {
  return {
    '@context': context,
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path),
    })),
  };
}

/** Escapes `<` so page copy can never close the script element early. */
export function serializeJsonLd(data: JsonLdObject): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
