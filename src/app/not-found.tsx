import type { Metadata } from 'next';
import Link from 'next/link';
import { Shopkeeper } from '@/components/art/shopkeeper';
import { Signboard } from '@/components/layout/signboard';
import { SiteShell } from '@/components/layout/site-shell';
import { ToolPanels } from '@/components/home/tool-panels';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = { title: 'Page not found | FileFix Studio' };

export default function NotFound() {
  return (
    <SiteShell mode="filefix">
      <Signboard
        title="Sorry, we don’t have that page"
        lead="It may have moved, or the address may have a typo. Everything else is still on the shelf."
        art={<Shopkeeper className="-mb-10 sm:-mb-12" />}
      >
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/">Go to FileFix Studio</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/formready">Go to FormReady</Link>
          </Button>
        </div>
      </Signboard>
      <ToolPanels />
    </SiteShell>
  );
}
