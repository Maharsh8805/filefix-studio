import type { FileGroup } from '@/engines/shared/detect';
import { formatLimit as size } from '@/lib/format';
import discord from './discord.json';
import email from './email.json';
import instagram from './instagram.json';
import { DestinationSchema, type Destination, type DestinationUse } from './schema';
import website from './website.json';
import whatsapp from './whatsapp.json';

export const OPTIMIZE_PATH = '/optimize';

/** Checked when loaded, so invalid data stops the build. */
export const destinations: Destination[] = [whatsapp, instagram, email, website, discord].map(
  (data) => DestinationSchema.parse(data),
);

export const destinationPath = ({ id }: Destination) => `${OPTIMIZE_PATH}/${id}`;
export const findDestination = (id: string) => destinations.find((entry) => entry.id === id);

const GROUPS: FileGroup[] = ['image', 'video', 'audio', 'pdf'];
export const groupsFor = ({ uses }: Destination) =>
  GROUPS.filter((group) => uses.some((use) => use[group]));

/** The rules in words, for the destination's page. */
export function describeUse(use: DestinationUse): { type: string; text: string }[] {
  const { image, video, audio, pdf } = use;
  const rows: { type: string; text: string }[] = [];
  if (image) {
    const shape = image.width
      ? `Exactly ${image.width} × ${image.height} pixels`
      : image.maxSide && `Up to ${image.maxSide} pixels on the longest side`;
    const format =
      image.format === 'auto' ? 'JPG, or WEBP if transparent' : image.format.toUpperCase();
    rows.push({
      type: 'Images',
      text: [shape, format, `under ${size(image.maxKB)}`].filter(Boolean).join(', '),
    });
  }
  if (video)
    rows.push({ type: 'Videos', text: `Up to ${video.side}p, MP4, under ${video.maxMB} MB` });
  if (audio) {
    rows.push({ type: 'Audio', text: `${audio.format.toUpperCase()}, under ${audio.maxMB} MB` });
  }
  if (pdf) rows.push({ type: 'PDFs', text: `Under ${size(pdf.maxKB)}` });
  return rows;
}
