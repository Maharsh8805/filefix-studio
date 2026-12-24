export type ErrorCode =
  | 'empty-file'
  | 'file-too-large'
  | 'too-many-pixels'
  | 'output-too-large'
  | 'wrong-type'
  | 'corrupt-file'
  | 'password-protected'
  | 'unsupported-browser'
  | 'download-failed'
  | 'engine-failed'
  | 'cancelled';

export class ToolError extends Error {
  constructor(
    readonly code: ErrorCode,
    /** Set when several files are handled together, to say which one is at fault. */
    readonly fileName?: string,
  ) {
    super(code);
    this.name = 'ToolError';
  }
}

export function toErrorCode(error: unknown): ErrorCode {
  return error instanceof ToolError ? error.code : 'engine-failed';
}

const MESSAGES: Record<ErrorCode, string> = {
  'empty-file':
    'This file is empty. Check that it finished downloading or copying, then try again.',
  'file-too-large':
    'This file is too large for your device to process. Try a smaller file, or use a desktop browser.',
  'too-many-pixels':
    'This image has too many pixels for your device’s memory. Try a desktop browser.',
  'output-too-large': 'That output size is too large. Choose smaller dimensions.',
  'wrong-type': 'This tool can’t open that type of file. Check the list of accepted formats.',
  'corrupt-file': 'This file looks damaged or incomplete. Try another copy of it.',
  'password-protected':
    'This PDF is locked with a password. Open it in a PDF reader, save a copy without the password, and use that copy.',
  'unsupported-browser':
    'Your browser is missing a feature this tool needs. Update it, or try the latest Chrome, Edge, Firefox or Safari.',
  'download-failed': 'Part of the tool didn’t load. Check your connection and try again.',
  'engine-failed':
    'Something went wrong with this file, possibly because your device ran out of memory. Close other tabs and try again, or try a smaller file.',
  cancelled: 'Cancelled.',
};

export function errorMessage(code: ErrorCode): string {
  return MESSAGES[code];
}
