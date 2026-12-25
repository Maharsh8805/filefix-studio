/** A parcel tied with string and addressed to wherever the file is going. */
export function ParcelArt({ to, className }: { to: string; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 224 176" fill="none" className={className}>
      <g transform="rotate(-4 112 92)">
        <path fill="#a9692f" d="M19 138h186v18c0 5-3 8-8 8H27c-5 0-8-3-8-8Z" />
        <path
          fill="#dd9f5f"
          d="M27 26h170c5 0 8 3 8 8v112c0 5-3 8-8 8H27c-5 0-8-3-8-8V34c0-5 3-8 8-8Z"
        />
        <path stroke="#c28145" strokeWidth="3" d="m19 50 40-24M205 50l-40-24" />
        <path stroke="#fffdf7" strokeWidth="6" d="M52 26v138M19 124h186" />
        <path
          stroke="#fffdf7"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M52 124c-8-18-28-20-27-8 1 9 15 10 27 8Zm0 0c4-19 24-24 26-13 1 9-13 13-26 13Zm0 0-12 22M52 124l15 19"
        />
        <path fill="#fffdf7" d="M72 40h122v66H72Z" />
        <path stroke="#1b37b0" strokeWidth="2" d="M77 45h112v56H77Z" />
        <text x="85" y="63" fill="#474c61" className="font-note text-[14px]">
          To
        </text>
        <text x="85" y="86" fill="#1b37b0" className="font-note text-[23px]">
          {to}
        </text>
        <path
          fill="#d8321f"
          stroke="#fffdf7"
          strokeWidth="3"
          strokeDasharray="4 2"
          d="M158 30h30v36h-30Z"
        />
        <path fill="#ffcb3d" d="m173 37 3 7 7 .6-5.5 5 1.8 7.4-6.3-4-6.3 4 1.8-7.4-5.5-5 7-.6Z" />
        <path
          stroke="#171a2b"
          strokeOpacity=".55"
          strokeWidth="2.5"
          strokeLinecap="round"
          d="M128 34c8-5 14 5 22 0s14 5 22 0M128 42c8-5 14 5 22 0s14 5 22 0"
        />
      </g>
    </svg>
  );
}
