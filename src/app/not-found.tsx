import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteShell } from '@/components/layout/site-shell';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = { title: 'Page not found | FileFix Studio' };

export default function NotFound() {
  return (
    <SiteShell mode="filefix">
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p className="mt-3 max-w-prose text-muted-foreground">
        This address doesn&apos;t match any page. It may have moved, or the link may have a typo.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button asChild>
          <Link href="/">Go to FileFix Studio</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/formready">Go to FormReady</Link>
        </Button>
      </div>
    </SiteShell>
  );
}
