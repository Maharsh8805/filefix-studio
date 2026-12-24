import type { ReactNode } from 'react';
import type { ModeId } from '@/config/site';
import { HINDI } from '@/content/hi/site';
import { Footer } from './footer';
import { Header } from './header';

/** Each route tree passes its own mode, so the static HTML is right before any JavaScript runs. */
export function SiteShell({
  mode,
  language,
  children,
}: {
  mode: ModeId;
  language?: 'hi';
  children: ReactNode;
}) {
  return (
    <div data-mode={mode} lang={language} className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
      >
        {language ? HINDI.skip : 'Skip to content'}
      </a>
      <Header mode={mode} language={language} />
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:py-12">
        {children}
      </main>
      <Footer language={language} />
    </div>
  );
}
