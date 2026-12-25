import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Consent } from '@/components/consent/consent';
import { HAS_ADS, HAS_SERVICES } from '@/config/services';
import { SITE_NAME, SITE_URL } from '@/config/site';
import { fontVariables } from '@/fonts';
import { noAdsScript } from '@/lib/consent';
import { themeScript } from '@/lib/theme';
import '@/styles/globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_NAME,
  applicationName: SITE_NAME,
};

/** The colour of the header, for the browser's own bar on phones. */
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#1a2036' },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {HAS_ADS && <script dangerouslySetInnerHTML={{ __html: noAdsScript }} />}
      </head>
      <body className="font-sans antialiased">
        {children}
        {HAS_SERVICES && <Consent />}
      </body>
    </html>
  );
}
