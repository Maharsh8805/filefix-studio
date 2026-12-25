import type { Metadata } from 'next';
import Link from 'next/link';
import { Signboard } from '@/components/layout/signboard';
import { SiteShell } from '@/components/layout/site-shell';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = { title: 'Page not found | FileFix Studio' };

export default function NotFound() {
  return (
    <SiteShell mode="filefix">
      <Signboard
        title="Page not found"
        lead="This address doesn’t match any page. It may have moved, or the link may have a typo."
      />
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
