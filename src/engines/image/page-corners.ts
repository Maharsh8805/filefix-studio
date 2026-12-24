export type Point = { x: number; y: number };
/** Top left, top right, bottom right, bottom left. */
export type Quad = [Point, Point, Point, Point];

type Line = { angle: number; distance: number; votes: number };
type Edges = { strength: Float32Array; angle: Float32Array; width: number; height: number };

const ANGLES = 180;
const LINES_FOUND = 60;
const STRONGEST = 12;
const OUTERMOST = 5;
/** A page smaller than this share of the picture is more likely to be something on the page. */
const MIN_AREA = 0.15;
const MIN_SUPPORT = 0.45;

/** How sharply the picture changes at each pixel, in any colour, and in which direction. */
function findEdges({ data, width, height }: ImageData): Edges {
  const strength = new Float32Array(width * height);
  const angle = new Float32Array(width * height);
  const soft = new Float32Array(width * height * 3);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      for (let c = 0; c < 3; c++) {
        let sum = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const sy = Math.min(height - 1, Math.max(0, y + dy));
            const sx = Math.min(width - 1, Math.max(0, x + dx));
            sum += data[(sy * width + sx) * 4 + c]! * (2 - Math.abs(dx)) * (2 - Math.abs(dy));
          }
        }
        soft[(y * width + x) * 3 + c] = sum / 16;
      }
    }
  }
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const at = y * width + x;
      for (let c = 0; c < 3; c++) {
        const read = (dx: number, dy: number) => soft[(at + dy * width + dx) * 3 + c]!;
        const gx =
          read(1, -1) + 2 * read(1, 0) + read(1, 1) - read(-1, -1) - 2 * read(-1, 0) - read(-1, 1);
        const gy =
          read(-1, 1) + 2 * read(0, 1) + read(1, 1) - read(-1, -1) - 2 * read(0, -1) - read(1, -1);
        const size = Math.hypot(gx, gy);
        if (size > strength[at]!) {
          strength[at] = size;
          angle[at] = Math.atan2(gy, gx);
        }
      }
    }
  }
  return { strength, angle, width, height };
}

/** Where a line enters and leaves the picture. Lines that only lean differently stay separate. */
function endsOf({ angle, distance }: Line, upright: boolean, width: number, height: number) {
  const turn = (angle * Math.PI) / ANGLES;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  return upright
    ? ([distance / cos, (distance - height * sin) / cos] as const)
    : ([distance / sin, (distance - width * cos) / sin] as const);
}

/** The strongest lines, plus the outermost, which a page full of writing would otherwise crowd out. */
function shortlist(lines: Line[]): Line[] {
  // Measured the same way round, so that lines leaning either way can be compared.
  const place = ({ angle, distance }: Line) => (angle >= 135 ? -distance : distance);
  const ordered = [...lines].sort((a, b) => place(a) - place(b));
  return [
    ...new Set([
      ...lines.slice(0, STRONGEST),
      ...ordered.slice(0, OUTERMOST),
      ...ordered.slice(-OUTERMOST),
    ]),
  ];
}

/** Straight lines (a Hough transform). Each edge pixel votes only for lines along its own edge. */
function findLines({ strength, angle, width, height }: Edges, threshold: number) {
  const reach = Math.ceil(Math.hypot(width, height));
  const votes = new Float32Array(ANGLES * reach * 2);
  const cos = Float32Array.from({ length: ANGLES }, (_, a) => Math.cos((a * Math.PI) / ANGLES));
  const sin = Float32Array.from({ length: ANGLES }, (_, a) => Math.sin((a * Math.PI) / ANGLES));
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const at = y * width + x;
      if (strength[at]! < threshold) continue;
      const centre = Math.round((angle[at]! / Math.PI) * ANGLES);
      for (let turn = -3; turn <= 3; turn++) {
        const a = (centre + turn + 2 * ANGLES) % ANGLES;
        const distance = Math.round(x * cos[a]! + y * sin[a]!) + reach;
        votes[a * reach * 2 + distance]!++;
      }
    }
  }

  const upright: Line[] = [];
  const level: Line[] = [];
  const candidates: Line[] = [];
  const least = Math.min(width, height) * 0.12;
  for (let i = 0; i < votes.length; i++) {
    if (votes[i]! < least) continue;
    const a = Math.floor(i / (reach * 2));
    candidates.push({ angle: a, distance: (i % (reach * 2)) - reach, votes: votes[i]! });
  }
  candidates.sort((a, b) => b.votes - a.votes);
  for (const line of candidates) {
    // An angle near 0 or 180 is the direction across an upright line.
    const isUpright = line.angle < 45 || line.angle >= 135;
    const list = isUpright ? upright : level;
    if (list.length >= LINES_FOUND) continue;
    const [from, to] = endsOf(line, isUpright, width, height);
    const repeats = list.some((other) => {
      const [otherFrom, otherTo] = endsOf(other, isUpright, width, height);
      return Math.abs(from - otherFrom) < 8 && Math.abs(to - otherTo) < 8;
    });
    if (!repeats) list.push(line);
  }
  return { upright: shortlist(upright), level: shortlist(level) };
}

function crossing(a: Line, b: Line): Point | null {
  const [ta, tb] = [(a.angle * Math.PI) / ANGLES, (b.angle * Math.PI) / ANGLES];
  const determinant = Math.cos(ta) * Math.sin(tb) - Math.sin(ta) * Math.cos(tb);
  if (Math.abs(determinant) < 0.3) return null;
  return {
    x: (a.distance * Math.sin(tb) - b.distance * Math.sin(ta)) / determinant,
    y: (b.distance * Math.cos(ta) - a.distance * Math.cos(tb)) / determinant,
  };
}

/** The share of a side that lies on an edge running the same way. */
function support({ strength, angle, width, height }: Edges, from: Point, to: Point, least: number) {
  const across = Math.atan2(to.y - from.y, to.x - from.x) + Math.PI / 2;
  const [nx, ny] = [Math.cos(across), Math.sin(across)];
  const steps = 48;
  let hits = 0;
  for (let i = 0; i < steps; i++) {
    const part = (i + 0.5) / steps;
    const [px, py] = [from.x + (to.x - from.x) * part, from.y + (to.y - from.y) * part];
    for (let shift = -2; shift <= 2; shift++) {
      const x = Math.round(px + nx * shift);
      const y = Math.round(py + ny * shift);
      if (x < 0 || y < 0 || x >= width || y >= height) continue;
      const at = y * width + x;
      if (strength[at]! >= least && Math.abs(Math.cos(angle[at]! - across)) > 0.9) {
        hits++;
        break;
      }
    }
  }
  return hits / steps;
}

export function quadArea(quad: Quad): number {
  let sum = 0;
  quad.forEach((point, i) => {
    const next = quad[(i + 1) % 4]!;
    sum += point.x * next.y - next.x * point.y;
  });
  return sum / 2;
}

/** Every corner turns the same way, and none is nearly flat or folded shut. */
export function isUsable(quad: Quad): boolean {
  return quad.every((point, i) => {
    const before = quad[(i + 3) % 4]!;
    const after = quad[(i + 1) % 4]!;
    const [ax, ay] = [point.x - before.x, point.y - before.y];
    const [bx, by] = [after.x - point.x, after.y - point.y];
    return ax * by - ay * bx > 0.25 * Math.hypot(ax, ay) * Math.hypot(bx, by);
  });
}

/** Moves a side to where the picture changes most, to better than a pixel. */
function sharpen({ strength, width, height }: Edges, from: Point, to: Point): Line {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const [dx, dy] = [(to.x - from.x) / length, (to.y - from.y) / length];
  const points: { along: number; off: number; weight: number }[] = [];
  for (let along = length * 0.06; along < length * 0.94; along += 2) {
    let [sum, total] = [0, 0];
    for (let off = -4; off <= 4; off++) {
      const x = Math.round(from.x + dx * along - dy * off);
      const y = Math.round(from.y + dy * along + dx * off);
      if (x < 0 || y < 0 || x >= width || y >= height) continue;
      const weight = strength[y * width + x]! ** 2;
      sum += weight * off;
      total += weight;
    }
    if (total > 0) points.push({ along, off: sum / total, weight: Math.sqrt(total) });
  }
  // A weighted straight-line fit.
  let [w, sa, so, saa, sao] = [1e-9, 0, 0, 0, 0];
  for (const { along, off, weight } of points) {
    w += weight;
    sa += weight * along;
    so += weight * off;
    saa += weight * along * along;
    sao += weight * along * off;
  }
  const spread = saa - (sa * sa) / w;
  const slope = spread > 1 ? (sao - (sa * so) / w) / spread : 0;
  const start = (so - slope * sa) / w;
  const at = (along: number) => ({
    x: from.x + dx * along - dy * (start + slope * along),
    y: from.y + dy * along + dx * (start + slope * along),
  });
  const [a, b] = [at(0), at(length)];
  const direction = Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2;
  return {
    angle: (direction * ANGLES) / Math.PI,
    distance: a.x * Math.cos(direction) + a.y * Math.sin(direction),
    votes: 0,
  };
}

/**
 * Finds a sheet of paper in a photo from the lines around it, or returns null. Give it a small copy,
 * about 480 pixels on the long side.
 */
export function findPageCorners(image: ImageData): Quad | null {
  const { width, height } = image;
  const edges = findEdges(image);
  const sorted = Float32Array.from(edges.strength).sort();
  const threshold = Math.max(24, sorted[Math.floor(sorted.length * 0.88)]!);
  const { upright, level } = findLines(edges, threshold);
  const slack = Math.max(width, height) * 0.03;
  const inside = ({ x, y }: Point) =>
    x > -slack && y > -slack && x < width + slack && y < height + slack;

  let best: { quad: Quad; score: number } | null = null;
  for (let u = 0; u < upright.length; u++) {
    for (let v = u + 1; v < upright.length; v++) {
      for (let i = 0; i < level.length; i++) {
        for (let j = i + 1; j < level.length; j++) {
          const [a, b, c, d] = [
            crossing(upright[u]!, level[i]!),
            crossing(upright[v]!, level[i]!),
            crossing(upright[v]!, level[j]!),
            crossing(upright[u]!, level[j]!),
          ];
          if (!a || !b || !c || !d) continue;
          let quad: Quad = a.x < b.x ? [a, b, c, d] : [b, a, d, c];
          if (quad[0].y > quad[3].y) quad = [quad[3], quad[2], quad[1], quad[0]];
          if (!quad.every(inside) || !isUsable(quad)) continue;
          const share = quadArea(quad) / (width * height);
          if (share < MIN_AREA) continue;
          let [total, weakest] = [0, 1];
          for (let side = 0; side < 4 && weakest >= MIN_SUPPORT; side++) {
            const found = support(edges, quad[side]!, quad[(side + 1) % 4]!, threshold);
            total += found / 4;
            weakest = Math.min(weakest, found);
          }
          if (weakest < MIN_SUPPORT) continue;
          const score = total ** 6 * Math.sqrt(share);
          if (!best || score > best.score) best = { quad, score };
        }
      }
    }
  }
  if (!best) return null;

  const { quad } = best;
  const sides = quad.map((point, i) => sharpen(edges, point, quad[(i + 1) % 4]!));
  const refined = quad.map((point, i) => {
    const corner = crossing(sides[(i + 3) % 4]!, sides[i]!);
    const near = corner && Math.hypot(corner.x - point.x, corner.y - point.y) < 10;
    const { x, y } = near ? corner : point;
    // Pixel centres are half a pixel in from the edge.
    return {
      x: Math.min(width, Math.max(0, x + 0.5)),
      y: Math.min(height, Math.max(0, y + 0.5)),
    };
  }) as Quad;
  return isUsable(refined) ? refined : quad;
}
