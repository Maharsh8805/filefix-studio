import type { Metadata } from 'next';
import Link from 'next/link';
import { Shopkeeper } from '@/components/art/shopkeeper';
import { ToolPanels } from '@/components/home/tool-panels';
import { Signboard } from '@/components/layout/signboard';
import { SiteShell } from '@/components/layout/site-shell';
import { Button } from '@/components/ui/button';
import RootLayout from './layout';

export { viewport } from './layout';

export const metadata: Metadata = { title: 'Page not found | FileFix Studio' };

/**
 * A whole document of its own. An ordinary `not-found` file would be copied into the data of every
 * page, twice, with its header and footer.
 */
export default function NotFound() {
  return (
    <RootLayout>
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
    </RootLayout>
  );
}
