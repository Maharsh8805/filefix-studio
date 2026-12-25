import type { ComponentType } from 'react';
import type { Check, ToolSetup } from '@/lib/requirements';

export type ToolResult = {
  blob: Blob;
  fileName: string;
  /** Short facts such as "1200 × 800" and "JPG". */
  details: string[];
  /** Present when the user set a size limit. */
  target?: { met: boolean; label: string };
  /** Anything the user should know, such as reduced dimensions. */
  notes: string[];
  /** The file compared with a form's requirements. */
  checks?: Check[];
  /** A tool that can put the original file right. */
  fix?: ToolSetup;
};

export type RunContext = {
  onProgress: (ratio: number, stage: string) => void;
  signal: AbortSignal;
};

/** null is an empty optional number. */
export type SettingValue = string | number | boolean | null | object;

type Option = { value: string; label: string };

export type Field<Settings> = {
  key: Extract<keyof Settings, string>;
  label: string;
  hint?: string;
  /** Shown only when this returns true. */
  when?: (settings: Settings) => boolean;
} & (
  | {
      control: 'number';
      min: number;
      max: number;
      step?: number;
      unit?: string;
      optional?: boolean;
    }
  | { control: 'range'; min: number; max: number }
  | { control: 'select'; options: Option[] | ((settings: Settings) => Option[]) }
  | { control: 'text' }
  | { control: 'password' }
  | { control: 'color' }
  | { control: 'toggle' }
);

export type EditorProps<Settings> = {
  file: File;
  settings: Settings;
  onChange: (changes: Partial<Settings>) => void;
};

type ParseResult<Settings> =
  | { success: true; data: Settings }
  | { success: false; error: { issues: { path: PropertyKey[]; message: string }[] } };

export type ToolRuntime<Settings extends object = Record<string, SettingValue>> = {
  /** A Zod schema. Its messages are shown next to the matching field. */
  schema: { safeParse: (input: unknown) => ParseResult<Settings> };
  defaults: Settings;
  fields: Field<Settings>[];
  /** Largest accepted file on this device. */
  maxFileMB: () => number;
  /** All files make one result, as when merging. Otherwise files are passed one at a time. */
  together?: { minFiles: number; label: string };
  /** Results describe the file the user chose, so there is nothing to download. */
  reportOnly?: boolean;
  run: (files: File[], settings: Settings, context: RunContext) => Promise<ToolResult[]>;
  /** Extra controls that need to see the file, such as a crop area. */
  Editor?: ComponentType<EditorProps<Settings>>;
};

/** Keeps full types inside a tool while the interface treats every tool the same way. */
export function defineRuntime<Settings extends object>(
  runtime: ToolRuntime<Settings>,
): ToolRuntime {
  return runtime as unknown as ToolRuntime;
}
