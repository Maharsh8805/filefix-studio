const TICK = 'm0 5 4 5 9-11';

/** An application form with everything accepted. The person is a drawing, not a real photo. */
export function FormArt({ className }: { className: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 340 300"
      fill="none"
      className={`[--foreground:var(--ink)] ${className}`}
    >
      <g transform="rotate(2.5 170 150)">
        <path
          className="fill-paper stroke-foreground"
          strokeWidth="2"
          strokeLinejoin="round"
          d="M41 19 291 17l3 262-252 2Z"
        />
        <path className="stroke-foreground" strokeWidth="6" strokeLinecap="round" d="M64 46h92" />
        <path
          className="stroke-border"
          strokeWidth="3"
          strokeLinecap="round"
          d="M64 64h70M64 100h98M64 126h112M64 152h88"
        />
        <path className="stroke-border" strokeWidth="3" strokeLinecap="round" d="M64 214h70" />
        <path
          className="stroke-foreground"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M68 196c7-22 16-26 15-12s-13 21-9 6 18-17 17-7 7 5 11-3 9-4 7 3 8 1 12-4 5 6 11 3 14-9 33-8"
        />
        <text x="64" y="236" className="fill-foreground font-note text-[15px]">
          sign 14 KB
        </text>
        <path
          className="stroke-primary"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          transform="translate(140 227)"
          d={TICK}
        />
      </g>

      <g transform="rotate(-4 232 100)">
        <path
          className="fill-paper stroke-foreground"
          strokeWidth="2"
          strokeLinejoin="round"
          d="M190 42l84-1 1 106-86 1Z"
        />
        <path className="fill-primary-soft" d="M197 49h70v91h-70Z" />
        <path className="fill-primary" d="M202 140c1-22 14-30 30-30s29 8 30 30Z" />
        <path fill="#c98d67" d="M224 100h16v14c-3 7-13 7-16 0Z" />
        <path fill="#dba27c" d="M216 82c0-15 7-22 16-22s16 7 16 22-7 25-16 25-16-10-16-25Z" />
        <path
          fill="#2b2320"
          d="M213 84c-3-21 8-31 20-31s21 9 18 31c-3-3-3-11-6-14-7 3-18 3-25-1-4 3-4 11-7 15Z"
        />
        <path
          className="stroke-foreground"
          strokeWidth="1.8"
          strokeLinecap="round"
          d="M225 85v1M239 85v1M227 96c3 3 7 3 10 0"
        />
        <path fill="#ffcb3d" opacity=".9" d="M212 31l41 3-1 14-41-3Z" />
      </g>
      <text
        x="180"
        y="170"
        className="fill-foreground font-note text-[15px]"
        transform="rotate(-3 180 170)"
      >
        photo 48 KB
      </text>
      <path
        className="stroke-primary"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        transform="translate(272 153)"
        d={TICK}
      />

      <g className="text-primary" transform="translate(2 10) rotate(-11 226 232)" opacity=".9">
        <rect
          x="166"
          y="206"
          width="124"
          height="50"
          rx="7"
          stroke="currentColor"
          strokeWidth="3.5"
        />
        <rect
          x="172"
          y="212"
          width="112"
          height="38"
          rx="4"
          stroke="currentColor"
          strokeWidth="1.3"
        />
        <text
          x="228"
          y="241"
          textAnchor="middle"
          fill="currentColor"
          className="font-heading text-[27px] font-extrabold tracking-wider"
        >
          READY
        </text>
      </g>
    </svg>
  );
}
