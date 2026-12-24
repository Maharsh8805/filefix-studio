import {
  ADTS,
  BlobSource,
  BufferTarget,
  Conversion,
  FLAC,
  Input,
  MATROSKA,
  MP3,
  MP4,
  MPEG_TS,
  OGG,
  Output,
  QTFF,
  WAVE,
  WEBM,
  type ConversionOptions,
  type OutputFormat,
} from 'mediabunny';
import { ToolError } from '../shared/errors';
import type { ReportStage } from '../shared/worker-client';
import type { MediaInfo } from './types';

// Not ALL_FORMATS, because that includes streaming playlists, which would fetch other files.
const FORMATS = [MP4, QTFF, WEBM, MATROSKA, MP3, WAVE, OGG, FLAC, ADTS, MPEG_TS];

export async function openMedia(file: Blob): Promise<Input> {
  if (file.size === 0) throw new ToolError('empty-file');
  const input = new Input({ source: new BlobSource(file), formats: FORMATS });
  if (!(await input.canRead().catch(() => false))) throw new ToolError('wrong-type');
  return input;
}

export async function describe(input: Input): Promise<MediaInfo> {
  try {
    const [video, audio, duration] = await Promise.all([
      input.getPrimaryVideoTrack(),
      input.getPrimaryAudioTrack(),
      input.computeDuration(),
    ]);
    if ((!video && !audio) || !(duration > 0)) throw new ToolError('corrupt-file');
    return {
      duration,
      hasAudio: audio !== null,
      video: video
        ? { width: await video.getDisplayWidth(), height: await video.getDisplayHeight() }
        : undefined,
    };
  } catch {
    throw new ToolError('corrupt-file');
  }
}

/** Runs a conversion, and fails rather than leaving out a track the user would miss. */
export async function convert(
  input: Input,
  format: OutputFormat,
  options: Omit<ConversionOptions, 'input' | 'output'>,
  report: ReportStage,
  stage: string,
) {
  const target = new BufferTarget();
  const output = new Output({ format, target });
  const conversion = await Conversion.init({
    tracks: 'primary',
    showWarnings: false,
    ...options,
    input,
    output,
  });
  for (const { track, reason } of conversion.discardedTracks) {
    if (reason === 'discarded_by_user' || track.type === 'subtitle') continue;
    if (reason === 'no_encodable_target_codec') throw new ToolError('unsupported-output');
    if (reason === 'undecodable_source_codec' || reason === 'unknown_source_codec') {
      throw new ToolError('unsupported-codec');
    }
  }
  if (!conversion.isValid) throw new ToolError('unsupported-output');
  conversion.onProgress = (ratio) => report(ratio, stage);
  await conversion.execute();
  if (!target.buffer) throw new ToolError('engine-failed');
  return {
    bytes: target.buffer,
    mime: format.mimeType,
    extension: format.fileExtension.slice(1),
  };
}
