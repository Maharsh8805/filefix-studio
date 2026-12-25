import { IS_PREVIEW } from '../site';
import exam from './example-exam.json';
import job from './example-job-form.json';
import university from './example-university.json';
import { PresetSchema, type Preset } from './schema';

/** Checked when loaded, so invalid data stops the build. See docs/PRESETS.md before editing. */
export const presets: Preset[] = [exam, job, university].map((data) => PresetSchema.parse(data));

/** What visitors are offered. Placeholders have pages, but nothing on the live site leads there. */
export const offeredPresets = presets.filter((preset) => preset.verified || IS_PREVIEW);

export const PRESET_CATEGORIES: Record<Preset['category'], string> = {
  exam: 'Exams',
  job: 'Jobs',
  university: 'Universities',
  'passport-id': 'Passports and ID',
  general: 'General',
};

export const presetPath = (preset: Preset) => `/formready/presets/${preset.id}`;
export const findPreset = (id: string) => presets.find((preset) => preset.id === id);
