import type { ReactNode } from 'react';
import { SiteShell } from '@/components/layout/site-shell';

export default function FormReadyLayout({ children }: { children: ReactNode }) {
  return <SiteShell mode="formready">{children}</SiteShell>;
}
