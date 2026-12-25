import type { ReactNode } from 'react';
import type { Kind } from '@/tools/kind';

/** A sheet of paper lying at an angle. `x` and `y` place its centre. */
function Sheet({
  x,
  y,
  turn,
  children,
}: {
  x: number;
  y: number;
  turn: number;
  children: ReactNode;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <g className="sheet">{children}</g>
    </g>
  );
}

const PAPER = {
  className: 'fill-paper stroke-foreground',
  strokeWidth: 2,
  strokeLinejoin: 'round',
} as const;

function Photo() {
  return (
    <g data-kind="image">
      <path {...PAPER} d="M-30-35 31-36 30 36-31 35Z" />
      <path className="fill-kind-soft" d="M-24-29h48v44h-48Z" />
      <circle cx="11" cy="-16" r="6" className="fill-kind" />
      <path className="fill-kind" d="M-24 15v-9l14-15 13 14 7-7 14 13v4Z" />
    </g>
  );
}

function Page() {
  return (
    <g data-kind="pdf">
      <path {...PAPER} d="M-27-36H13l15 15 -1 57h-55Z" />
      <path
        className="fill-kind-soft stroke-foreground"
        strokeWidth="2"
        strokeLinejoin="round"
        d="M13-36v15h15Z"
      />
      <path
        className="stroke-kind"
        strokeWidth="3"
        strokeLinecap="round"
        d="M-18-12H8M-18-1h35M-18 10h33M-18 21h20"
      />
    </g>
  );
}

function Clip() {
  return (
    <g data-kind="video">
      <path {...PAPER} d="M-39-27 39-26v53l-79-1Z" />
      <path className="fill-kind-soft" d="M-26-20h52v40h-52Z" />
      <path className="fill-kind" d="M-8-11 12 0-8 11Z" />
      <path
        className="stroke-foreground"
        strokeWidth="3"
        strokeDasharray="4 6"
        d="M-33-20v42M33-20v42"
      />
    </g>
  );
}

function Sound() {
  return (
    <g data-kind="audio">
      <path {...PAPER} d="M-37-25 38-26v50l-76 2Z" />
      <path
        className="stroke-kind"
        strokeWidth="4"
        strokeLinecap="round"
        d="M-27-3v6M-18-10v20M-9-5v10M0-16v32M9-9v18M18-13v26M27-4v8"
      />
    </g>
  );
}

const DRAWINGS: Record<Exclude<Kind, 'form'>, () => ReactNode> = {
  image: Photo,
  pdf: Page,
  video: Clip,
  audio: Sound,
};

/** Drawn on the server, so it adds nothing to a page's JavaScript. */
export function FileArt({ kinds }: { kinds: Exclude<Kind, 'form'>[] }) {
  const places =
    kinds.length > 2
      ? [
          { x: 58, y: 50, turn: -9 },
          { x: 240, y: 52, turn: 8 },
          { x: 178, y: 62, turn: -4 },
          { x: 116, y: 56, turn: 5 },
        ]
      : [
          { x: 126, y: 54, turn: -7 },
          { x: 174, y: 58, turn: 6 },
        ];
  const shown = kinds.length === 1 ? [kinds[0]!, kinds[0]!] : kinds;
  return (
    <svg aria-hidden viewBox="0 0 300 108" fill="none" className="h-24 w-auto max-w-full sm:h-28">
      {shown.map((kind, index) => {
        const Drawing = DRAWINGS[kind];
        return (
          <Sheet key={index} {...places[index]!}>
            <Drawing />
          </Sheet>
        );
      })}
    </svg>
  );
}
