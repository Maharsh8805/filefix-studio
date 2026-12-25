import localFont from 'next/font/local';

/** All text. Hindi uses the device's own font, because the matching one is over 250 KB. */
const text = localFont({
  src: './anek-latin.woff2',
  weight: '100 800',
  variable: '--font-anek',
  display: 'swap',
  fallback: ['system-ui', 'sans-serif'],
});

/** Big lettering, after the hand-painted lettering on the streets of Gujarat. */
const sign = localFont({
  src: './shrikhand.woff2',
  weight: '400',
  variable: '--font-shrikhand',
  display: 'swap',
  fallback: ['system-ui', 'sans-serif'],
});

/** Writing on the drawn form only, so it isn't worth loading early. */
const note = localFont({
  src: './kalam.woff2',
  weight: '400',
  variable: '--font-kalam',
  display: 'swap',
  preload: false,
  fallback: ['cursive'],
});

export const fontVariables = `${text.variable} ${sign.variable} ${note.variable}`;
