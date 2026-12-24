// Builds the site into out-services/ with ads and analytics on, using made-up ids, for the browser tests.
import { spawnSync } from 'node:child_process';
import { renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const { status } = spawnSync('pnpm build', {
  shell: true,
  stdio: 'inherit',
  env: {
    ...process.env,
    NEXT_PUBLIC_ADS_ENABLED: '1',
    NEXT_PUBLIC_ADSENSE_CLIENT: 'ca-pub-0000000000000000',
    NEXT_PUBLIC_AD_UNIT_PROCESSING: '1',
    NEXT_PUBLIC_AD_UNIT_RESULT: '2',
    NEXT_PUBLIC_AD_UNIT_CONTENT: '3',
    NEXT_PUBLIC_AD_UNIT_SIDEBAR: '4',
    NEXT_PUBLIC_GA_ID: 'G-TEST',
    NEXT_PUBLIC_CLOUDFLARE_ANALYTICS_TOKEN: 'test',
  },
});
if (status !== 0) process.exit(status ?? 1);
rmSync(join(root, 'out-services'), { recursive: true, force: true });
renameSync(join(root, 'out'), join(root, 'out-services'));
