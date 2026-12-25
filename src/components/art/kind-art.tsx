import type { ReactNode } from 'react';
import type { Kind } from '@/tools/kind';

/* Paint-tin colours, the same in light and dark. */
const RED = '#d8321f';
const DEEP_RED = '#8f1a10';
const YELLOW = '#ffcb3d';
const BLUE = '#1b37b0';
const NAVY = '#141b45';
const SKY = '#8fd3ff';
const GREEN = '#118049';
const PINK = '#ff8fb8';
const WHITE = '#fffdf7';
/** Thin parts, dark on light paint and light on dark. */
const LINE = 'var(--on-field)';

function Camera() {
  return (
    <>
      <path fill={NAVY} d="M52 39h22v12H52zM146 33h34v18h-34z" />
      <path fill={WHITE} d="M151 38h24v10h-24z" />
      <path fill={RED} d="M80 52l9-23c1-3 3-4 6-4h34c3 0 5 1 6 4l9 23Z" />
      <path
        fill={RED}
        d="M34 50h156c8 0 13 5 13 13v82c0 8-5 13-13 13H34c-8 0-13-5-13-13V63c0-8 5-13 13-13Z"
      />
      <path fill={YELLOW} d="M21 72h182v13H21z" />
      <path fill={DEEP_RED} d="M21 138h182v7c0 8-5 13-13 13H34c-8 0-13-5-13-13Z" />
      <circle cx="112" cy="103" r="44" fill={WHITE} />
      <circle cx="112" cy="103" r="36" fill={NAVY} />
      <circle cx="112" cy="103" r="25" fill={BLUE} />
      <circle cx="112" cy="103" r="13" fill={NAVY} />
      <path fill={SKY} d="M97 92c4-7 11-11 18-10l-2 6c-5 0-9 3-12 8Z" />
      <circle cx="180" cy="99" r="7" fill={YELLOW} />
      <path
        stroke={YELLOW}
        strokeWidth="6"
        strokeLinecap="round"
        d="M163 21V7M182 25l9-11M192 38l14-5"
      />
    </>
  );
}

function Television() {
  return (
    <>
      <path stroke={LINE} strokeWidth="6" strokeLinecap="round" d="M104 38 74 6M118 38l34-27" />
      <circle cx="73" cy="7" r="6" fill={RED} />
      <circle cx="153" cy="10" r="6" fill={RED} />
      <path stroke={LINE} strokeWidth="9" strokeLinecap="round" d="m58 152-9 17M168 152l9 17" />
      <path
        fill={BLUE}
        d="M34 36h158c9 0 14 5 14 14v90c0 9-5 14-14 14H34c-9 0-14-5-14-14V50c0-9 5-14 14-14Z"
      />
      <path
        fill={WHITE}
        d="M44 48c34-4 74-4 108 0 5 1 7 3 8 8 2 26 2 52 0 78-1 5-3 7-8 8-34 4-74 4-108 0-5-1-7-3-8-8-2-26-2-52 0-78 1-5 3-7 8-8Z"
      />
      <path fill={SKY} d="M46 57c32-4 72-4 104 0 2 25 2 51 0 76-32 4-72 4-104 0-2-25-2-51 0-76Z" />
      <circle cx="126" cy="76" r="11" fill={YELLOW} />
      <path
        fill={GREEN}
        d="M45 112c14-16 26-24 38-16 10 6 18 14 30 10 14-5 26-4 38 4l-1 23c-32 4-72 4-104 0Z"
      />
      <path fill={WHITE} d="M82 74c0-4 4-6 8-4l32 20c4 3 4 7 0 10l-32 20c-4 2-8 0-8-4Z" />
      <path fill={RED} d="M89 80 115 95 89 110Z" />
      <circle cx="183" cy="66" r="9" fill={YELLOW} />
      <circle cx="183" cy="92" r="9" fill={YELLOW} />
      <path
        stroke={NAVY}
        strokeWidth="4"
        strokeLinecap="round"
        d="M183 60v6M179 95l4-3M174 114h18M174 124h18M174 134h18"
      />
    </>
  );
}

function Loudspeaker() {
  return (
    <>
      <path fill={LINE} d="M150 104h14l10 62h-34Z" />
      <path fill={LINE} d="M122 160h70c4 0 6 2 6 6v4h-82v-4c0-4 2-6 6-6Z" />
      <path fill={NAVY} d="M164 70h30c8 0 12 5 12 12v14c0 7-4 12-12 12h-30Z" />
      <path fill={BLUE} d="M76 24c24 34 56 46 92 48v34c-36 2-68 14-92 48Z" />
      <path fill={SKY} d="M92 45c22 20 46 26 76 27v9c-34-1-58-9-80-29Z" />
      <ellipse cx="76" cy="89" rx="27" ry="66" fill={YELLOW} />
      <ellipse cx="78" cy="89" rx="19" ry="53" fill={RED} />
      <ellipse cx="84" cy="89" rx="9" ry="27" fill={DEEP_RED} />
      <path
        stroke="var(--letters)"
        strokeWidth="7"
        strokeLinecap="round"
        d="M35 62c-5 17-5 37 0 54M16 46c-9 27-9 59 0 86"
      />
    </>
  );
}

function TiedFile() {
  return (
    <>
      <path fill={SKY} d="m44 34 138-12 10 116-138 12Z" />
      <path fill={WHITE} d="m38 30 142-4 3 120-142 4Z" />
      <path fill={WHITE} stroke={NAVY} strokeOpacity=".18" strokeWidth="2" d="M34 36h146v118H34Z" />
      <path
        fill={YELLOW}
        d="M30 44h70l12-13h62c6 0 9 3 9 9v110c0 7-4 11-11 11H34c-7 0-11-4-11-11V51c0-5 2-7 7-7Z"
      />
      <path fill="#e9a516" d="M23 146h160v4c0 7-4 11-11 11H34c-7 0-11-4-11-11Z" />
      <path fill={WHITE} d="M46 62h92v46H46Z" />
      <path stroke={RED} strokeWidth="2.5" d="M51 67h82v36H51Z" />
      <text x="92" y="95" textAnchor="middle" fill={BLUE} className="font-sign text-[27px]">
        PDF
      </text>
      <path stroke={GREEN} strokeWidth="8" d="M160 32v129M23 124h160" />
      <path
        fill={GREEN}
        d="M160 124c-8-20-30-22-30-9 0 10 17 12 30 9Zm0 0c6-21 28-25 30-12 1 10-16 14-30 12Z"
      />
      <path stroke={GREEN} strokeWidth="7" strokeLinecap="round" d="m158 126-13 23M162 126l16 20" />
      <circle cx="160" cy="124" r="7" fill="#0a5c33" />
    </>
  );
}

function PassportPhotos() {
  const face = (x: number, shirt: string) => (
    <g transform={`translate(${x} 0)`}>
      <path fill={SKY} d="M0 0h62v76H0Z" />
      <path fill={shirt} d="M4 76c1-17 11-23 27-23s26 6 27 23Z" />
      <path fill="#b87a50" d="M24 42h14v13c-3 6-11 6-14 0Z" />
      <path fill="#cf9264" d="M16 30c0-13 6-19 15-19s15 6 15 19-6 21-15 21-15-8-15-21Z" />
      <path
        fill="#2a1c18"
        d="M13 33C10 14 19 6 31 6s21 8 18 27c-3-3-3-10-6-13-7 3-17 3-23-1-4 3-4 10-7 14Z"
      />
    </g>
  );
  return (
    <>
      <path fill={YELLOW} d="m36 20 150-8 9 140-150 9Z" />
      <g transform="translate(37 20) rotate(3)">
        <path fill={WHITE} d="M0 0h152v136H0Z" />
        <g transform="translate(10 9) scale(1 .78)">
          {face(0, RED)}
          {face(70, RED)}
        </g>
        <g transform="translate(10 73) scale(1 .78)">
          {face(0, RED)}
          {face(70, RED)}
        </g>
      </g>
      <path
        fill={PINK}
        d="M184 96c12-6 24 4 20 15-2 7-8 10-15 9l-34 26-6-9 27-22c-3-8 0-16 8-19Zm4 9c-5 2-6 9-1 10 5 0 8-6 6-9-1-1-3-2-5-1Z"
      />
    </>
  );
}

const DRAWINGS: Record<Kind, () => ReactNode> = {
  image: Camera,
  video: Television,
  audio: Loudspeaker,
  pdf: TiedFile,
  form: PassportPhotos,
};

/** One object for each kind of file. Drawn on the server, so it adds no JavaScript. */
export function KindArt({ kind, className }: { kind: Kind; className?: string }) {
  const Drawing = DRAWINGS[kind];
  return (
    <svg aria-hidden viewBox="0 0 224 176" fill="none" className={className}>
      <Drawing />
    </svg>
  );
}
