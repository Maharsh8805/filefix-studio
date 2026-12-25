/** A strip of the bright diamonds painted along the sides of lorries. */
export function TruckBorder() {
  return (
    <svg aria-hidden className="block h-5 w-full">
      <defs>
        <pattern id="truck-border" width="96" height="20" patternUnits="userSpaceOnUse">
          <path fill="#ffc629" d="M0 0h96v20H0Z" />
          <path fill="#d8321f" d="m24 1 21 9-21 9L3 10Z" />
          <path fill="#fffdf7" d="m24 5 11 5-11 5-11-5Z" />
          <path fill="#118049" d="m72 1 21 9-21 9-21-9Z" />
          <path fill="#ff8fb8" d="m72 5 11 5-11 5-11-5Z" />
          <circle cx="48" cy="10" r="2.6" fill="#1b37b0" />
          <circle cx="0" cy="10" r="2.6" fill="#1b37b0" />
          <circle cx="96" cy="10" r="2.6" fill="#1b37b0" />
        </pattern>
      </defs>
      <rect width="100%" height="20" fill="url(#truck-border)" />
    </svg>
  );
}
