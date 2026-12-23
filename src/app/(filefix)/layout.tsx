import type { ReactNode } from 'react';
import { SiteShell } from '@/components/layout/site-shell';

export default function FileFixLayout({ children }: { children: ReactNode }) {
  return <SiteShell mode="filefix">{children}</SiteShell>;
}
