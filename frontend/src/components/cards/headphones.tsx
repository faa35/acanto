/**
 * Pixel headphones for the Discord avatar, worn while I'm listening to Spotify, plus little notes
 * floating off them. piixpal has no headphones, so they're drawn here the way piixpal draws its
 * sprites: plain strings, one character per pixel, "." for see-through.
 * The bobbing and the notes are CSS (.vibing / .vibe-note in globals.scss) and stop for reduced motion.
 */

const PALETTE: Record<string, string> = {
  k: "#17121f", // outline (piixpal's)
  b: "#eee0c9", // cream shell and band
  h: "#fffaf0", // shine
  s: "#c8b89e", // shade
  c: "#3b3546", // ear cushion
  g: "#1db954", // Spotify green
};

// 34 × 21, 3px pixels: the band hugs the 80px avatar, the cups sit at ear height
const HEADPHONES = [
  "............kkkkkkkkkk............",
  "..........kkbbbbbbbbbbkk..........",
  "........kkbbkkkkkkkkkkbbkk........",
  ".......kbbkk..........kkbbk.......",
  "......kbkk..............kkbk......",
  ".....kbk..................kbk.....",
  "....kbk....................kbk....",
  "...kbk......................kbk...",
  "...kbk......................kbk...",
  "..kbk........................kbk..",
  "..kbk........................kbk..",
  ".kkkk........................kkkk.",
  "khhbkk......................kkbhhk",
  "khbbkck....................kckbbhk",
  "kbbgkck....................kckgbbk",
  "kbbgkck....................kckgbbk",
  "kbbgkck....................kckgbbk",
  "kbbgkck....................kckgbbk",
  "kbbbkck....................kckbbbk",
  "ksbbkk......................kkbbsk",
  ".kkkk........................kkkk.",
];

/** Puts a dark 1-pixel outline round a shape drawn with "#" (filled with green), so it shows on any background. */
function outlined(shape: string[]): string[] {
  const filled = (r: number, c: number) => shape[r - 1]?.[c - 1] === "#";
  return Array.from({ length: shape.length + 2 }, (_, r) =>
    Array.from({ length: shape[0].length + 2 }, (_, c) => {
      if (filled(r, c)) return "g";
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (filled(r + dr, c + dc)) return "k";
      return ".";
    }).join("")
  );
}

const NOTES = {
  eighth: outlined(["..##.", "..#.#", "..#..", "..#..", "###..", "###.."]), // ♪
  beamed: outlined(["..#####", "..#...#", "..#...#", "###.###", "###.###"]), // ♫
};

/** Turns sprite rows into SVG rects (one per run of the same colour). */
function Pixels({ rows, scale, className }: { rows: string[]; scale: number; className?: string }) {
  const w = rows[0].length;
  const h = rows.length;
  const rects: JSX.Element[] = [];
  rows.forEach((line, y) => {
    for (let x = 0; x < w; ) {
      let end = x + 1;
      while (line[end] === line[x]) end++;
      if (line[x] !== ".") {
        rects.push(<rect key={`${x},${y}`} x={x} y={y} width={end - x} height={1} fill={PALETTE[line[x]]} />);
      }
      x = end;
    }
  });
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      width={w * scale}
      height={h * scale}
      shapeRendering="crispEdges"
      className={className}
      aria-hidden
    >
      {rects}
    </svg>
  );
}

/** Goes inside the 80px avatar ring (so it bobs with the head). */
export function Headphones() {
  return (
    <Pixels rows={HEADPHONES} scale={3} className="media-muted pointer-events-none absolute -left-[11px] -top-[8px] max-w-none" />
  );
}

/** Goes next to the ring (so the notes rise straight up while the head bobs). */
export function VibeNotes() {
  return (
    <div aria-hidden className="media-muted pointer-events-none absolute left-[76px] top-[12px] h-0 w-0">
      <span className="vibe-note left-0 top-0">
        <Pixels rows={NOTES.eighth} scale={2} />
      </span>
      <span className="vibe-note left-[6px] top-[6px] [animation-delay:1.3s]">
        <Pixels rows={NOTES.beamed} scale={2} />
      </span>
    </div>
  );
}
