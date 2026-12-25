import type { ComponentType } from 'react';

export type LegalMeta = {
  title: string;
  h1: string;
  description: string;
  path: string;
  reviewed: boolean;
};
type LegalModule = { default: ComponentType; meta: LegalMeta };

export const legalPages = {
  about: () => import('./about.mdx') as Promise<LegalModule>,
  openSource: () => import('./open-source.mdx') as Promise<LegalModule>,
  contact: () => import('./contact.mdx') as Promise<LegalModule>,
  privacy: () => import('./privacy.mdx') as Promise<LegalModule>,
  terms: () => import('./terms.mdx') as Promise<LegalModule>,
  cookies: () => import('./cookies.mdx') as Promise<LegalModule>,
};

export type LegalPageId = keyof typeof legalPages;
