export type ToolResult = {
  file: Blob;
  fileName: string;
  /** Undefined when the tool has no size target. */
  targetMet?: boolean;
  notes?: string[];
};

export type ProgressUpdate = { ratio: number; stage: string };

export type ToolRuntime<Settings = Record<string, unknown>> = {
  /** Validates settings and throws if they are invalid (a Zod schema satisfies this). */
  settingsSchema: { parse: (input: unknown) => Settings };
  defaults: Settings;
  run: (
    files: File[],
    settings: Settings,
    onProgress: (update: ProgressUpdate) => void,
  ) => Promise<ToolResult[]>;
};

/** Tool id to lazily loaded runtime. A tool cannot go live without an entry here. */
export const toolRuntimes: Record<string, () => Promise<ToolRuntime>> = {};
