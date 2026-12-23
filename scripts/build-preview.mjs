// Builds with hidden tools included. Works the same in PowerShell, cmd and bash.
import { spawnSync } from 'node:child_process';

const result = spawnSync('pnpm build', {
  shell: true,
  stdio: 'inherit',
  env: { ...process.env, NEXT_PUBLIC_PREVIEW: '1' },
});
process.exit(result.status ?? 1);
