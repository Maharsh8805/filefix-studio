import type { ReactNode } from 'react';
import { SiteShell } from '@/components/layout/site-shell';

export default function HindiLayout({ children }: { children: ReactNode }) {
  return (
    <SiteShell mode="formready" language="hi">
      {children}
    </SiteShell>
  );
}
