import type { ReactNode } from 'react';
import type { ModeId } from '@/config/site';
import { Footer } from './footer';
import { Header } from './header';

/** Each route tree passes its own mode, so the static HTML is right before any JavaScript runs. */
export function SiteShell({ mode, children }: { mode: ModeId; children: ReactNode }) {
  return (
    <div data-mode={mode} className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <Header mode={mode} />
      <noscript>
        <p className="bg-[#c92a1e] px-4 pt-10 pb-4 text-center text-lg font-bold text-white">
          The tools run inside your browser, so they need JavaScript. Turn it on in your browser’s
          settings, then reload this page.
        </p>
      </noscript>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:py-12">
        {children}
      </main>
      <Footer />
    </div>
  );
}
