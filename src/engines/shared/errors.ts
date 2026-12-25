export type ErrorCode =
  | 'empty-file'
  | 'file-too-large'
  | 'too-many-pixels'
  | 'output-too-large'
  | 'wrong-type'
  | 'corrupt-file'
  | 'password-protected'
  | 'wrong-password'
  | 'not-locked'
  | 'no-text'
  | 'unsupported-codec'
  | 'unsupported-output'
  | 'no-such-page'
  | 'no-audio'
  | 'no-video'
  | 'empty-range'
  | 'gif-too-long'
  | 'target-too-small'
  | 'no-subject'
  | 'no-face'
  | 'sheet-too-small'
  | 'too-large-to-enlarge'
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
    'This PDF is locked with a password. Remove the password with our PDF Unlocker first, then use that copy.',
  'wrong-password':
    'That password doesn’t open this PDF. Check capital letters and spaces, then try again.',
  'not-locked': 'This PDF has no password, so there is nothing to remove.',
  'no-text':
    'There is no text in this PDF, only pictures. It is probably a scan, and this tool can’t read words from pictures.',
  'unsupported-codec':
    'Your browser can’t read the format used inside this file. Try the latest Chrome, Edge or Safari on a computer.',
  'unsupported-output':
    'Your browser can’t create this format. Choose another one, or use the latest Chrome or Edge.',
  'no-such-page': 'Some of those pages aren’t in this PDF. Check the page numbers and try again.',
  'no-audio': 'This file has no sound in it.',
  'no-video': 'This file has no picture in it, only sound. Try the audio tools instead.',
  'empty-range':
    'Nothing is left between the start and the end. Check both times against the length of the file.',
  'gif-too-long':
    'That would make an enormous GIF. Choose a shorter part, a smaller width or fewer frames a second.',
  'target-too-small':
    'This file is too long to fit in that size at a usable quality. Choose a larger size, or trim it first.',
  'no-subject':
    'Nothing stood out from the background. Choose the other kind of subject, or try a clearer photo.',
  'no-face':
    'No face was found. Use a photo taken from the front, in good light, with the whole head in view.',
  'sheet-too-small':
    'That many photos of this size don’t fit on the paper. Choose fewer photos or larger paper.',
  'too-large-to-enlarge':
    'This picture is already too large for your device to enlarge. Try 2×, crop it first, or use Chrome or Edge on a computer with a graphics card.',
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
