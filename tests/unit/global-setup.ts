import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { ENGINE_FILES } from '../../src/config/vendor';

/** Some tests read the files that a build copies into public/vendor. A fresh clone has none yet. */
export default function setup() {
  if (Object.values(ENGINE_FILES).some(({ url }) => !existsSync(`public${url}`))) {
    execFileSync(process.execPath, ['scripts/copy-vendor.mjs'], { stdio: 'inherit' });
  }
}
