/** The person at the counter. The bottom edge of the drawing is the top of the counter. */
export function Shopkeeper({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 260 176" fill="none" className={className}>
      {/* Shirt, with the pens every shop has in the pocket */}
      <path fill="#1b37b0" d="M20 176c-2-42 14-60 52-68l28-8h52l32 8c38 8 58 26 56 68Z" />
      <path fill="#fffdf7" d="M98 98l30 24 30-24 9 11-23 26-16-13-16 13-24-26Z" />
      <path stroke="#142a8a" strokeWidth="3" d="M128 124v52" />
      <circle cx="128" cy="142" r="3" fill="#fffdf7" />
      <circle cx="128" cy="160" r="3" fill="#fffdf7" />
      <path stroke="#ffcb3d" strokeWidth="5" strokeLinecap="round" d="M172 138v12" />
      <path stroke="#d8321f" strokeWidth="5" strokeLinecap="round" d="M182 135v15" />
      <path fill="#142a8a" d="M161 146h32v30h-32Z" />

      {/* Neck, ears and face */}
      <path fill="#a96b43" d="M110 84h36v20c-6 14-30 14-36 0Z" />
      <ellipse cx="89" cy="60" rx="8" ry="11" fill="#b87a50" />
      <ellipse cx="167" cy="60" rx="8" ry="11" fill="#b87a50" />
      <path fill="#cf9264" d="M90 48c0-28 14-40 38-40s38 12 38 40c0 34-16 52-38 52S90 82 90 48Z" />

      {/* Hair, going grey at the sides */}
      <path
        fill="#231a1c"
        d="M88 52C80 18 98 1 130 2c30 0 46 18 38 50-4-6-4-16-10-22-20 6-42 4-54-6-8 6-10 18-16 28Z"
      />
      <path
        fill="#8b8a92"
        d="M88 52c-2-8-2-14-1-20l6 5c-1 5-3 10-5 15ZM168 52c2-8 2-14 1-20l-6 5c1 5 3 10 5 15Z"
      />

      {/* A pencil behind the ear */}
      <path stroke="#d8321f" strokeWidth="6" strokeLinecap="round" d="m152 34 34 10" />
      <path stroke="#fffdf7" strokeWidth="6" d="m182 43 5 1.5" />

      <path
        stroke="#231a1c"
        strokeWidth="4"
        strokeLinecap="round"
        d="M102 43c4-4 11-5 16-2M138 41c5-3 12-2 16 2"
      />
      <g className="eyes">
        <circle cx="111" cy="57" r="3.6" fill="#231a1c" />
        <circle cx="145" cy="57" r="3.6" fill="#231a1c" />
      </g>
      <path
        stroke="#231a1c"
        strokeWidth="3"
        d="M98 50h25c1 13-3 19-12 19s-14-6-13-19ZM133 50h25c1 13-4 19-13 19s-13-6-12-19ZM123 54c3-2 7-2 10 0"
      />
      <path stroke="#a96b43" strokeWidth="3" strokeLinecap="round" d="M128 60c-2 6-3 9 1 11" />
      <path fill="#231a1c" d="M128 75c-6-4-15-3-20 5 7 2 14 2 20-1 6 3 13 3 20 1-5-8-14-9-20-5Z" />
      <path stroke="#7d3a24" strokeWidth="3" strokeLinecap="round" d="M118 86c6 4 14 4 20 0" />

      {/* Hands on the counter */}
      <path fill="#cf9264" d="M30 176c-4-12 4-20 18-20h22c12 0 18 8 16 20Z" />
      <path fill="#cf9264" d="M178 176c-2-12 4-20 16-20h20c14 0 22 8 18 20Z" />
      <path
        stroke="#a96b43"
        strokeWidth="2.5"
        strokeLinecap="round"
        d="M46 165v11M58 164v12M70 165v11M192 165v11M204 164v12M216 165v11"
      />
    </svg>
  );
}
