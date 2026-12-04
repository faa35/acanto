"use client";

import { useEffect, useRef } from "react";

/**
 * The cobweb in the spider's card. piixpal's spider (Thread) comes without a web, so it's drawn here
 * in piixpal's pixel style: 2px blocks (as wide as the spider's string), in the string's colour
 * (--piix-thread, so it follows the theme). It sits in the bottom-left corner, away from the spider.
 *  - It sways a pixel or two in a slow breeze, and trembles when you brush across it.
 *  - Click or tap a thread and that part breaks: the pixels there fall away, and so does any piece
 *    no longer tied to the wall. onBreak is called too (the card uses it to startle the spider).
 *  - A few seconds after the last break the threads are spun back, one by one.
 *  - Reduced motion: no swaying or falling bits; breaks and repairs just happen.
 *    Nothing runs while the card is off screen.
 */

type Point = [number, number];
type Corner = "tl" | "tr" | "bl" | "br";
type Strand = {
  pts: Point[]; // in the web's own frame: the corner is 0,0 and x / y point into the card
  alive: boolean[];
  joins: { end: number; spoke: number; at: number }[]; // where a ring's ends are tied onto spokes
};
type Web = { corner: Corner; R: number; extent: number; phase: number; strands: Strand[] };
// (extent = how far its furthest thread reaches from the corner)
type Pluck = { web: Web; x: number; y: number; t0: number; amp: number };
type Bit = { x: number; y: number; vx: number; vy: number; age: number }; // a broken-off pixel, in card px

const PX = 2; // one web pixel, in CSS px
const SWAY = 1.6; // px at the outer edge
const FRAME_MS = 40; // a slightly choppy 25 fps, like the pals
const BREAK_R = 13; // a click tears a hole this big (radius, px), about a fingertip
const REPAIR_AFTER = 5; // seconds after the last break
const SPIN_RATE = 4; // pixels of thread spun back per frame
const BIT_LIFE = 1.1; // seconds a falling bit lasts

/** Small seeded random numbers, so the web looks the same on every visit. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Points every ~3px along a straight line, or along a curve through control point c. */
function sample(a: Point, b: Point, c?: Point): Point[] {
  const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    if (!c) return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const u = 1 - t;
    return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
  });
}

const strand = (pts: Point[], joins: Strand["joins"] = []): Strand => ({ pts, alive: pts.map(() => true), joins });

/**
 * A corner web. The card's two edges are its outer anchors: spokes fan out from the corner between
 * them (listed first), and every ring runs from edge to edge, sagging towards the corner and tied
 * onto each spoke on the way, so the web hangs off the card's sides instead of floating.
 * `climb`: the outer ring's last thread doesn't stop at the web's edge but runs up the second
 * edge (the left side, for the bottom-left web) to this height, like a long anchor line.
 */
function makeWeb(corner: Corner, R: number, seed: number, climb = 0): Web {
  const rand = seeded(seed);
  // fewer spokes and rings on a small web, so the threads stay ~20px apart and don't clump
  const inner = R < 110 ? 3 : 4;
  const angles = Array.from({ length: inner }, (_, i) => ((90 * (i + 1)) / (inner + 1) + (rand() - 0.5) * 8) * (Math.PI / 180));
  const reach = () => R * (0.86 + rand() * 0.14);
  // anchor points: along one edge, the spokes' tips, along the other edge
  const tips: Point[] = [[reach(), 0], ...angles.map((a): Point => {
    const len = reach();
    return [Math.cos(a) * len, Math.sin(a) * len];
  }), [0, reach()]];
  const strands: Strand[] = tips.slice(1, -1).map((tip) => strand(sample([0, 0], tip)));
  const spokeOf = (t: number) => (t > 0 && t < tips.length - 1 ? t - 1 : -1); // -1 = a card edge
  const rings = Math.max(3, Math.min(6, Math.round(R / 24)));
  // cross threads left out, as "ring,slot" (ring 0 is nearest the corner, slot 0 starts at the
  // bottom edge): a few holes inside the web, while the outer ring stays whole
  const leftOut = new Set(["2,1", "2,2", `${rings - 2},0`, `${rings - 2},3`]);
  for (let k = 0; k < rings; k++) {
    const f = 0.26 + (0.72 * k) / (rings - 1);
    for (let i = 0; i < tips.length - 1; i++) {
      if (k > 1 && rand() < 0.08) continue; // and a few at random, so it looks lived in
      const a: Point = [tips[i][0] * f, tips[i][1] * f];
      const b: Point = [tips[i + 1][0] * f, tips[i + 1][1] * f];
      const sag = 1 - (0.14 + rand() * 0.08);
      const anchor = climb > b[1] && k === rings - 1 && i === tips.length - 2;
      const pts = anchor
        ? // dips a little from the spoke tip, then runs up close to the side to the anchor point
          sample(a, [0, climb], [a[0] * 0.35, a[1] * 0.95])
        : sample(a, b, [((a[0] + b[0]) / 2) * sag, ((a[1] + b[1]) / 2) * sag]);
      if (leftOut.has(`${k},${i}`)) continue; // (after the random numbers above, so the rest keeps its shape)
      const joins: Strand["joins"] = [];
      [i, i + 1].forEach((t, side) => {
        const s = spokeOf(t);
        if (s >= 0) joins.push({ end: side ? pts.length - 1 : 0, spoke: s, at: Math.round(f * (strands[s].pts.length - 1)) });
      });
      strands.push(strand(pts, joins));
    }
  }
  const extent = Math.max(...strands.flatMap((s) => s.pts.map(([x, y]) => Math.hypot(x, y))));
  return { corner, R, extent, phase: rand() * 6, strands };
}

/** Sized to the card, staying clear of the spider (top right). */
const makeWebs = (W: number, H: number): Web[] => {
  const R = Math.min(W * 0.62, H * 0.55, 180);
  return [makeWeb("bl", R, 7, Math.min(H - 16, R * 1.9))];
};

/** How far a point of a web has moved at time t: the breeze, plus ripples from any plucks. */
function offset(web: Web, x: number, y: number, t: number, plucks: Pluck[]): Point {
  const r = Math.hypot(x, y) || 1;
  const ux = x / r;
  const uy = y / r;
  // the corner and the ends tied onto the card's edges stay put; the middle sways most
  const hold = Math.min(1, Math.min(x, y) / 24);
  const sway = SWAY * hold * Math.min(1, r / web.R) * Math.sin(t * 1.3 + web.phase + r * 0.012);
  let dx = -uy * sway;
  let dy = ux * sway;
  for (const p of plucks) {
    if (p.web !== web) continue;
    const dt = t - p.t0;
    const d = Math.hypot(x - p.x, y - p.y);
    const a = p.amp * Math.min(1, Math.min(x, y) / 8) * Math.exp(-dt * 2.2 - d / 60) * Math.sin(dt * 38 - d * 0.18);
    dx += ux * a;
    dy += uy * a;
  }
  return [dx, dy];
}

/**
 * After a break: any piece of thread that is no longer tied to the wall, directly or through other
 * threads, drops. Returns the points that went.
 */
function dropLoose(web: Web): Point[] {
  const parent: number[] = [];
  const find = (a: number): number => (parent[a] === a ? a : (parent[a] = find(parent[a])));
  const pieceOf = web.strands.map((s) => {
    let current = -1;
    return s.alive.map((alive, i) => {
      if (!alive) return -1;
      if (i === 0 || !s.alive[i - 1]) parent.push((current = parent.length));
      return current;
    });
  });
  // threads tie together where a ring meets a spoke
  web.strands.forEach((s, si) =>
    s.joins.forEach((j) => {
      const a = pieceOf[si][j.end];
      const b = pieceOf[j.spoke][j.at];
      if (a >= 0 && b >= 0) parent[find(a)] = find(b);
    })
  );
  // pieces touching the walls (or the corner) hold
  const held = new Set<number>();
  web.strands.forEach((s, si) => s.pts.forEach(([x, y], i) => pieceOf[si][i] >= 0 && Math.min(x, y) < 3 && held.add(find(pieceOf[si][i]))));
  const fell: Point[] = [];
  web.strands.forEach((s, si) =>
    s.pts.forEach((p, i) => {
      if (pieceOf[si][i] >= 0 && !held.has(find(pieceOf[si][i]))) {
        s.alive[i] = false;
        fell.push(p);
      }
    })
  );
  return fell;
}

/** Spins back up to n pixels of broken thread: spokes first (from the corner out), then the rings. */
function repair(web: Web, n: number) {
  for (const s of web.strands) {
    if (n <= 0) return;
    if (!s.alive.includes(false)) continue;
    if (!s.alive.includes(true)) {
      s.alive[0] = true; // a thread that's all gone starts again from its first end
      n--;
    }
    // close the gaps from their alive edges
    while (n > 0) {
      const i = s.alive.findIndex((a, k) => !a && (s.alive[k - 1] || s.alive[k + 1]));
      if (i < 0) break;
      s.alive[i] = true;
      n--;
    }
  }
}

export default function SpiderWebs({ onBreak }: { onBreak?: () => void }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const breakRef = useRef(onBreak);
  breakRef.current = onBreak;

  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!box || !canvas || !ctx) return;

    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0;
    let H = 0;
    let dpr = 1;
    let webs: Web[] = [];
    let plucks: Pluck[] = [];
    let bits: Bit[] = [];
    let color = "";
    let visible = false;
    let raf = 0;
    let last = 0;
    let lastT = 0;
    let lastBreak = -Infinity;
    let repairTimer = 0;
    const start = performance.now();
    const now = () => (performance.now() - start) / 1000;

    const left = (c: Corner) => c[1] === "l";
    const top = (c: Corner) => c[0] === "t";
    /** web frame -> card px */
    const toCard = (web: Web, x: number, y: number): Point => [left(web.corner) ? x : W - x, top(web.corner) ? y : H - y];

    const draw = (t: number) => {
      const dt = Math.min(0.1, Math.max(0, t - lastT));
      lastT = t;
      const cell = Math.max(1, Math.round(PX * dpr)); // whole device pixels, so the blocks stay crisp
      const unit = cell / dpr;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = color;
      ctx.globalAlpha = 1;
      plucks = plucks.filter((p) => t - p.t0 < 2.5);

      for (const web of webs) {
        if (!still && t - lastBreak > REPAIR_AFTER) repair(web, SPIN_RATE);
        const plot = (gx: number, gy: number) =>
          ctx.fillRect(
            left(web.corner) ? gx * cell : canvas.width - (gx + 1) * cell,
            top(web.corner) ? gy * cell : canvas.height - (gy + 1) * cell,
            cell,
            cell
          );
        for (const s of web.strands) {
          let prev: Point | null = null;
          s.pts.forEach(([x, y], i) => {
            if (!s.alive[i]) {
              prev = null; // a gap
              return;
            }
            const [dx, dy] = still ? [0, 0] : offset(web, x, y, t, plucks);
            const g: Point = [Math.round((x + dx) / unit), Math.round((y + dy) / unit)];
            if (!prev) plot(g[0], g[1]);
            else {
              // join to the previous point with a one-pixel line (Bresenham), so there are no holes
              let [x0, y0]: Point = prev;
              const sx = g[0] > x0 ? 1 : -1;
              const sy = g[1] > y0 ? 1 : -1;
              const ax = Math.abs(g[0] - x0);
              const ay = -Math.abs(g[1] - y0);
              let err = ax + ay;
              while (x0 !== g[0] || y0 !== g[1]) {
                const e2 = 2 * err;
                if (e2 >= ay) {
                  err += ay;
                  x0 += sx;
                }
                if (e2 <= ax) {
                  err += ax;
                  y0 += sy;
                }
                plot(x0, y0);
              }
            }
            prev = g;
          });
        }
      }

      // broken-off bits tumble down and fade
      bits = bits.filter((b) => (b.age += dt) < BIT_LIFE);
      for (const b of bits) {
        b.vy += 420 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        ctx.globalAlpha = 1 - b.age / BIT_LIFE;
        ctx.fillRect(Math.round((b.x * dpr) / cell) * cell, Math.round((b.y * dpr) / cell) * cell, cell, cell);
      }
      ctx.globalAlpha = 1;
    };

    const readColor = () => {
      color = getComputedStyle(canvas).color;
    };

    const resize = () => {
      W = box.clientWidth;
      H = box.clientHeight;
      dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      webs = makeWebs(W, H);
      plucks = [];
      bits = [];
      readColor();
      draw(now());
    };

    const loop = (ms: number) => {
      raf = requestAnimationFrame(loop);
      if (ms - last < FRAME_MS) return;
      last = ms;
      draw(now());
    };
    const run = () => {
      cancelAnimationFrame(raf);
      if (!still && visible && !document.hidden) raf = requestAnimationFrame(loop);
    };

    /** The pointer in a web's frame, and whether a live thread is within `reach` px of it. */
    const near = (web: Web, e: PointerEvent | MouseEvent, reach: number) => {
      const rect = box.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const lx = left(web.corner) ? px : W - px;
      const ly = top(web.corner) ? py : H - py;
      const hit =
        Math.hypot(lx, ly) < web.extent + reach &&
        web.strands.some((s) => s.pts.some(([x, y], i) => s.alive[i] && Math.hypot(x - lx, y - ly) < reach));
      return { lx, ly, hit };
    };

    // brushing a thread plucks it (and shows it can be clicked)
    const lastPluck = new Map<Web, number>();
    const onMove = (e: PointerEvent) => {
      const t = now();
      let over = false;
      for (const web of webs) {
        const { lx, ly, hit } = near(web, e, 6);
        if (!hit) continue;
        over = true;
        if (still || t - (lastPluck.get(web) ?? -1) < 0.15) continue;
        lastPluck.set(web, t);
        plucks.push({ web, x: lx, y: ly, t0: t, amp: 2.5 });
      }
      box.style.cursor = over ? "pointer" : "";
    };

    // a click / tap breaks the threads right there (click, not pointerdown, so scrolling a phone doesn't)
    const onClick = (e: MouseEvent) => {
      const t = now();
      for (const web of webs) {
        const { lx, ly, hit } = near(web, e, 12);
        if (!hit) continue;
        const gone: Point[] = [];
        for (const s of web.strands) {
          s.pts.forEach(([x, y], i) => {
            if (s.alive[i] && Math.hypot(x - lx, y - ly) < BREAK_R) {
              s.alive[i] = false;
              gone.push([x, y]);
            }
          });
        }
        gone.push(...dropLoose(web));
        lastBreak = t;
        breakRef.current?.();
        if (still) {
          // no falling and no spinning: the web just comes back whole a few seconds later
          clearTimeout(repairTimer);
          repairTimer = window.setTimeout(() => {
            webs.forEach((w) => w.strands.forEach((s) => s.alive.fill(true)));
            draw(now());
          }, REPAIR_AFTER * 1000);
        } else {
          plucks.push({ web, x: lx, y: ly, t0: t, amp: 4 }); // what's left shakes
          for (const [x, y] of gone) {
            const [cx, cy] = toCard(web, x, y);
            bits.push({ x: cx, y: cy, vx: (Math.random() - 0.5) * 60, vy: -15 - Math.random() * 45, age: Math.random() * 0.2 });
          }
        }
      }
      draw(now());
    };

    const ro = new ResizeObserver(resize);
    ro.observe(box);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      run();
    });
    io.observe(box);
    // the theme switch changes the thread colour
    const mo = new MutationObserver(() => {
      readColor();
      draw(now());
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style"] });
    document.addEventListener("visibilitychange", run);
    box.addEventListener("pointermove", onMove);
    box.addEventListener("click", onClick);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(repairTimer);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      document.removeEventListener("visibilitychange", run);
      box.removeEventListener("pointermove", onMove);
      box.removeEventListener("click", onClick);
    };
  }, []);

  return (
    <div ref={boxRef} aria-hidden className="absolute inset-0">
      <canvas
        ref={canvasRef}
        className="h-full w-full text-[var(--piix-thread)] opacity-50 transition-opacity duration-500 group-hover:opacity-80"
      />
    </div>
  );
}
