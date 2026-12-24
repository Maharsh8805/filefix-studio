import { SNIFF_LENGTH, looksLikePdf, sniffFileKind } from './file-type';

export type FileGroup = 'image' | 'pdf' | 'video' | 'audio';

const AUDIO_BRANDS = ['M4A ', 'M4B ', 'M4P '];
/** The first box in a QuickTime file that has no "ftyp" box. */
const QUICKTIME_BOXES = ['moov', 'mdat', 'wide', 'free', 'skip'];

function sniffMedia(bytes: Uint8Array, name: string): 'video' | 'audio' | null {
  const text = (start: number, end: number) => String.fromCharCode(...bytes.subarray(start, end));
  if (text(4, 8) === 'ftyp') {
    return AUDIO_BRANDS.includes(text(8, 12)) || /\.m4[abpr]$/i.test(name) ? 'audio' : 'video';
  }
  if (QUICKTIME_BOXES.includes(text(4, 8))) return 'video';
  // WEBM and MKV
  if ([0x1a, 0x45, 0xdf, 0xa3].every((byte, i) => bytes[i] === byte)) return 'video';
  if (text(0, 3) === 'ID3' || text(0, 4) === 'OggS' || text(0, 4) === 'fLaC') return 'audio';
  if (text(0, 4) === 'RIFF' && text(8, 12) === 'WAVE') return 'audio';
  // MP3 and AAC without a header
  if (bytes[0] === 0xff && (bytes[1]! & 0xe0) === 0xe0) return 'audio';
  return null;
}

/** Works out which tools suit a file. Null means that no tool can open it. */
export async function detectGroup(file: File): Promise<FileGroup | null> {
  const start = new Uint8Array(await file.slice(0, 1024).arrayBuffer());
  const kind = sniffFileKind(start.subarray(0, SNIFF_LENGTH));
  if (kind === 'gif' || kind === 'bmp') return null;
  if (kind === 'pdf') return 'pdf';
  if (kind) return 'image';
  return sniffMedia(start, file.name) ?? (looksLikePdf(start) ? 'pdf' : null);
}
