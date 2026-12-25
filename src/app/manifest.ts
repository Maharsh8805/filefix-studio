import type { MetadataRoute } from 'next';
import { MODES, SITE_NAME } from '@/config/site';

export const dynamic = 'force-static';

/** Lets a phone or computer add the site to its home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: 'FileFix',
    description: MODES.filefix.tagline,
    start_url: '/',
    display: 'standalone',
    background_color: '#ffc629',
    theme_color: '#1b37b0',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
