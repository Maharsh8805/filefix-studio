import { FileText, Film, Image as Picture, Music } from 'lucide-react';
import { useState } from 'react';
import { BlobImage } from './blob-image';

const KINDS = [
  { match: /^image\/|\.(jpe?g|png|webp|avif|hei[cf])$/i, Icon: Picture },
  { match: /^video\/|\.(mp4|mov|webm|mkv|m4v)$/i, Icon: Film },
  { match: /^audio\/|\.(mp3|wav|m4a|aac|ogg|flac)$/i, Icon: Music },
];
/** Drawing larger pictures this small would cost more memory than it is worth. */
const MAX_BYTES = 15 * 1024 * 1024;

/** A small picture of a chosen file, or a drawing of its kind when the browser can't show it. */
export function FileThumb({ file }: { file: File }) {
  const [failed, setFailed] = useState(false);
  const kind = KINDS.find(({ match }) => match.test(file.type) || match.test(file.name));
  const Icon = kind?.Icon ?? FileText;
  return (
    <span
      aria-hidden
      className="mr-2 grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-primary-soft text-primary"
    >
      {Icon === Picture && file.size <= MAX_BYTES && !failed ? (
        <BlobImage
          blob={file}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="size-full object-cover"
        />
      ) : (
        <Icon className="size-6" />
      )}
    </span>
  );
}
