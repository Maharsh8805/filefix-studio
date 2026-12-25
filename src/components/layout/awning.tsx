/* Red, blue, green and pink cloth, with white between. */
const STRIPES = [
  '#d8321f',
  '#fffdf7',
  '#1b37b0',
  '#fffdf7',
  '#118049',
  '#fffdf7',
  '#e0447f',
  '#fffdf7',
];
const WIDTH = 40;

const scallop = (x: number, top: number) =>
  `M${x} 0h${WIDTH}v${top}a${WIDTH / 2} 12 0 0 1-${WIDTH} 0Z`;

/** The shop's awning, hanging from the header over whatever is below it. */
export function Awning() {
  return (
    <svg aria-hidden className="pointer-events-none relative z-10 -mb-7 block h-7 w-full">
      <defs>
        <pattern
          id="awning"
          width={WIDTH * STRIPES.length}
          height="28"
          patternUnits="userSpaceOnUse"
        >
          {STRIPES.map((_, i) => (
            <path key={i} d={scallop(i * WIDTH, 15)} fill="#000" opacity=".2" />
          ))}
          {STRIPES.map((colour, i) => (
            <path key={i} d={scallop(i * WIDTH, 11)} fill={colour} />
          ))}
        </pattern>
      </defs>
      <rect width="100%" height="28" fill="url(#awning)" />
    </svg>
  );
}
