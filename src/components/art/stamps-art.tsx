type SheetProps = { size: string; stamp: string; colour: string; turn: number; children: string };

function Sheet({ size, stamp, colour, turn, children }: SheetProps) {
  return (
    <g transform={children}>
      <path
        fill="#fffdf7"
        stroke="#171a2b"
        strokeWidth="2.5"
        strokeLinejoin="round"
        d="m2 4 126-3 3 152-126 3Z"
      />
      <path fill="#8fd3ff" d="M16 18h44v54H16Z" />
      <path fill="#1b37b0" d="M19 72c1-14 8-19 19-19s18 5 19 19Z" />
      <path fill="#cf9264" d="M28 39c0-9 4-13 10-13s10 4 10 13-4 15-10 15-10-6-10-15Z" />
      <path
        fill="#231a1c"
        d="M26 41c-2-13 5-18 12-18s14 5 12 18c-2-2-2-7-4-9-5 2-11 2-15 0-3 2-3 6-5 9Z"
      />
      <path
        stroke="#d5d9e4"
        strokeWidth="4"
        strokeLinecap="round"
        d="M72 26h42M72 40h34M72 54h40M16 138h50"
      />
      <text x="16" y="96" fill="#171a2b" className="font-note text-[17px]">
        {size}
      </text>
      <g transform={`rotate(${turn} 80 116)`} fill="none" stroke={colour}>
        <rect
          x="20"
          y="100"
          width="122"
          height="34"
          rx="6"
          strokeWidth="3.5"
          fill="#fffdf7"
          fillOpacity=".7"
        />
        <rect x="25" y="105" width="112" height="24" rx="3" strokeWidth="1.2" />
        <text
          x="81"
          y="124.5"
          textAnchor="middle"
          fill={colour}
          stroke="none"
          className="font-heading text-[19px] font-extrabold tracking-wider"
        >
          {stamp}
        </text>
      </g>
    </g>
  );
}

/** The same photo twice: turned away for its size, then accepted. */
export function StampsArt({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 330 190" fill="none" className={className}>
      <Sheet size="photo 812 KB" stamp="REJECTED" colour="#c92a1e" turn={-9}>
        translate(10 14) rotate(-4 65 78)
      </Sheet>
      <path
        className="stroke-[#1b37b0] dark:stroke-[#ffd84d]"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M152 96c10-6 16-5 26 0M168 86l11 10-13 9"
      />
      <Sheet size="photo 48 KB" stamp="READY" colour="#0f6b3e" turn={-6}>
        translate(186 16) rotate(3 65 78)
      </Sheet>
    </svg>
  );
}
