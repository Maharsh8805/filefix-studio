/** Change the domain here. Also update public/_headers (a unit test checks they agree). */
export const SITE_URL = 'https://filefix.studio';

/** Origin for WASM and model files too large for Cloudflare Pages (25 MiB per file). */
export const ASSET_ORIGIN = 'https://assets.filefix.studio';

export const SITE_NAME = 'FileFix Studio';

/** Public contact address. While this is null, menus and the footer leave out the contact page. */
export const CONTACT_EMAIL: string | null = null;

/** Preview builds include hidden tools and are never indexed. On by default in development. */
export const IS_PREVIEW =
  process.env.NEXT_PUBLIC_PREVIEW === '1' || process.env.NODE_ENV === 'development';

export const PRIVACY_LINE = 'Your files are processed on your device and never uploaded.';

export type ModeId = 'filefix' | 'formready';

export type Mode = {
  id: ModeId;
  name: string;
  tagline: string;
  /** Accent token; the colours for each mode are in src/styles/globals.css. */
  accent: 'blue' | 'green';
  homeUrl: string;
};

export const MODES: Record<ModeId, Mode> = {
  filefix: {
    id: 'filefix',
    name: 'FileFix Studio',
    tagline: 'One Platform. Every File. Every Fix.',
    accent: 'blue',
    homeUrl: '/',
  },
  formready: {
    id: 'formready',
    name: 'FormReady',
    tagline: 'Application-ready photos, signatures and documents.',
    accent: 'green',
    homeUrl: '/formready',
  },
};

export function modeForPath(path: string): ModeId {
  return /^\/formready(\/|$)/.test(path) ? 'formready' : 'filefix';
}
