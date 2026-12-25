import localFont from 'next/font/local';

/** Headings. Hindi headings use the device's own font, because the matching one is over 250 KB. */
const heading = localFont({
  src: './anek-latin.woff2',
  weight: '100 800',
  variable: '--font-anek',
  display: 'swap',
  fallback: ['system-ui', 'sans-serif'],
});

/** Short handwritten notes only, so it isn't worth loading early. */
const note = localFont({
  src: './kalam.woff2',
  weight: '400',
  variable: '--font-kalam',
  display: 'swap',
  preload: false,
  fallback: ['cursive'],
});

export const fontVariables = `${heading.variable} ${note.variable}`;
