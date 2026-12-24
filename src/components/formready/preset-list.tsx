import Link from 'next/link';
import { PRESET_CATEGORIES, presetPath, presets } from '@/config/presets';

export function PresetList() {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {presets.map((preset) => (
        <li key={preset.id}>
          <Link
            href={presetPath(preset)}
            className="flex h-full flex-col rounded-xl border bg-background p-5 transition-colors hover:border-primary"
          >
            <span className="font-semibold">{preset.name}</span>
            <span className="mt-1 text-sm text-muted-foreground">
              {PRESET_CATEGORIES[preset.category]}:{' '}
              {preset.documents.map((document) => document.label.toLowerCase()).join(', ')}
            </span>
            {!preset.verified && <span className="mt-3 text-sm font-medium">Not yet verified</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
