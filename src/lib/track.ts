import { HAS_ANALYTICS } from '@/config/services';

type Size = 'under 100 KB' | '100 KB to 1 MB' | '1 to 10 MB' | '10 to 100 MB' | 'over 100 MB';
type Duration = 'under 1 s' | '1 to 5 s' | '5 to 30 s' | '30 s to 2 min' | 'over 2 min';

/** Everything that can be sent. Never add a file name, or anything from inside a file. */
type Events = {
  tool_view: { tool: string };
  file_selected: { tool: string; type: string; size: Size; count: number };
  process_start: { tool: string };
  process_success: { tool: string; duration: Duration; target_met: boolean };
  process_error: { tool: string; code: string };
  download: { tool: string };
  batch_download: { tool: string; count: number };
  preset_selected: { preset: string };
  mode_switch: { to: string };
  cross_mode_click: { to: string };
  continue_with: { to: string };
};
type Sender = (name: string, params: object) => void;

/** Undefined until we know whether the visitor allows analytics. */
let sender: Sender | null | undefined;
let waiting: [string, object][] = [];

export function track<Name extends keyof Events>(name: Name, params: Events[Name]) {
  if (!HAS_ANALYTICS) return;
  if (sender) sender(name, params);
  else if (sender === undefined && waiting.length < 20) waiting.push([name, params]);
}

/** Pass null if analytics isn't allowed. Anything still waiting is then thrown away unsent. */
export function setSender(next: Sender | null) {
  sender = next;
  if (next) waiting.forEach(([name, params]) => next(name, params));
  waiting = [];
}

export function sizeBucket(bytes: number): Size {
  const kb = bytes / 1000;
  if (kb < 100) return 'under 100 KB';
  if (kb < 1000) return '100 KB to 1 MB';
  if (kb < 10_000) return '1 to 10 MB';
  return kb < 100_000 ? '10 to 100 MB' : 'over 100 MB';
}

export function durationBucket(ms: number): Duration {
  if (ms < 1000) return 'under 1 s';
  if (ms < 5000) return '1 to 5 s';
  if (ms < 30_000) return '5 to 30 s';
  return ms < 120_000 ? '30 s to 2 min' : 'over 2 min';
}

/** The browser guesses this from the extension. Anything unusual could be identifying. */
export const fileType = (file: File) =>
  /^((image|video|audio)\/[\w.+-]{1,20}|application\/pdf)$/.test(file.type) ? file.type : 'other';
