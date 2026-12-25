import Link from 'next/link';
import { PRESET_CATEGORIES, presetPath, presets } from '@/config/presets';

export function PresetList() {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {presets.map((preset) => (
        <li key={preset.id}>
          <Link
            href={presetPath(preset)}
            className="flex h-full flex-col rounded-2xl border-[3px] border-primary p-5 on-paper decoration-2 underline-offset-4 hover:underline"
          >
            <span className="text-xl font-bold">{preset.name}</span>
            <span className="mt-1 text-muted-foreground">
              {PRESET_CATEGORIES[preset.category]}:{' '}
              {preset.documents.map((document) => document.label.toLowerCase()).join(', ')}
            </span>
            {!preset.verified && <span className="mt-3 font-semibold">Not yet verified</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
