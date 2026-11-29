"use client";

/**
 * Loads piixpal (https://piixpal.dvkk.dev, MIT) in the browser only: the small shared engine
 * (which includes <piix-crowd>) plus just the pals a card asks for, never the 133-component bundle.
 * The site's tweaks are applied once, right after the engine loads and before anything draws:
 *  - the crowd's colours are swapped for warm ones that match the site;
 *  - the crowd can spell text over several lines (see addMultilineSupport);
 *  - pals stay visible on the dark theme (see styleLayer).
 */

// warm colours that sit with the site's palette (instead of piixpal's bright defaults)
export const CROWD_PALETTE = ["#eee0c9", "#c8a97e", "#c4704f", "#8a9a5b", "#7f9cb0", "#a67f8e", "#d4a843", "#9fb59a"];

// only these pals are bundled (a static map so the bundler doesn't pull in every component file)
const PALS = {
  thread: () => import("piixpal/c/thread"),
  bitbug: () => import("piixpal/c/bitbug"),
  fireflies: () => import("piixpal/c/fireflies"),
  lurk: () => import("piixpal/c/lurk"),
  bumble: () => import("piixpal/c/bumble"),
};
export type PalName = keyof typeof PALS;

type Point = [number, number];

/**
 * piixpal's crowd only spells a single line, fitted to the stage width. This wraps its
 * word-layout step so text with line breaks is stacked line by line (centred) and fitted by the
 * letters' real edges, using the same sampling and agent assignment as the original. Single-line
 * text still goes to piixpal's own code, and if a future version changes these internals the patch
 * is skipped (it just spells one line). piixpal is pinned to 0.4.0 in package.json.
 */
function addMultilineSupport(Crowd: any) {
  const proto = Crowd?.prototype;
  if (!proto || typeof proto._targets !== "function" || proto._siuuMultiline) return;
  const original = proto._targets;

  proto._targets = function (this: any) {
    const text: string = this.getAttribute("text") || "";
    if (!text.includes("\n") || this.mode !== "form" || !this._W || !Array.isArray(this._agents)) {
      return original.call(this);
    }
    this._agents.forEach((a: any) => {
      a.tx = a.ty = null;
    });

    const lines = text.split("\n").slice(0, 8);
    const size = 40;
    const lineH = Math.ceil(size * 0.85); // tight lines: the letters are fitted by their real edges below
    const font = `900 ${size}px ${getComputedStyle(this).fontFamily || "sans-serif"}`;
    const cv = document.createElement("canvas");
    const g = cv.getContext("2d", { willReadFrequently: true });
    if (!g) return original.call(this);
    g.font = font;
    const width = Math.ceil(Math.max(...lines.map((l) => g.measureText(l).width))) + 4;
    cv.width = width;
    cv.height = lineH * lines.length;
    g.font = font;
    g.textBaseline = "top";
    g.textAlign = "center";
    lines.forEach((l, i) => g.fillText(l, width / 2, 2 + i * lineH));

    // sample the letters into points, as fine as needed to give (almost) every agent a spot
    const data = g.getImageData(0, 0, cv.width, cv.height).data;
    const sample = (step: number) => {
      const pts: Point[] = [];
      for (let y = 0; y < cv.height; y += step)
        for (let x = 0; x < cv.width; x += step) if (data[(y * cv.width + x) * 4 + 3] > 120) pts.push([x, y]);
      return pts;
    };
    let pts: Point[] = [];
    for (let step = 8; step >= 1; step--) {
      pts = sample(step);
      if (pts.length >= this._agents.length * 0.92) break;
    }
    if (!pts.length) return original.call(this);

    // fit the letters' actual edges into the stage, leaving room at the top for the sprites'
    // heads and at the bottom for the hint, then hand out spots left to right
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const [x, y] of pts) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const top = 28;
    const bottom = 40;
    const bw = maxX - minX + 1;
    const bh = maxY - minY + 1;
    const k = Math.min((this._W - 40) / bw, (this._H - top - bottom) / bh);
    const ox = (this._W - bw * k) / 2 - minX * k;
    const oy = top + (this._H - top - bottom - bh * k) / 2 - minY * k;
    const spots = pts.map(([x, y]) => [ox + x * k, oy + y * k] as Point).sort((a, b) => a[0] - b[0]);
    const agents = this._agents.slice().sort((a: any, b: any) => a.x - b.x);
    agents.forEach((a: any, i: number) => {
      const s = spots[Math.floor((i * spots.length) / agents.length)];
      if (s && i < spots.length) {
        a.tx = s[0];
        a.ty = s[1];
      }
    });
  };
  proto._siuuMultiline = true;
}

/**
 * Pals are drawn with near-black outlines (and the spider's string is near-black), so on the dark
 * theme they vanish. piixpal draws them in its own shadow-DOM layer, which page CSS can't reach,
 * so a small stylesheet is added to that layer. It reads two variables set in globals.scss:
 *   --piix-outline  a thin cream "sticker" outline around every pal (dark theme only)
 *   --piix-thread   the colour of the spider's string
 */
function styleLayer(kit: any) {
  const root: ShadowRoot | undefined = kit?.getLayer?.();
  if (!root || root.querySelector("style[data-site]")) return;
  const style = document.createElement("style");
  style.setAttribute("data-site", "");
  style.textContent =
    ".a canvas{filter:var(--piix-outline,none)}" + ".thread{color:var(--piix-thread,#1b1226)!important;opacity:.85}";
  root.appendChild(style);
}

let core: Promise<any> | null = null;

/** The engine (+ <piix-crowd>), loaded once, with the site's tweaks applied. */
export function loadPiixpalCore(): Promise<any> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (!core) {
    core = import("piixpal/core").then(() => {
      const kit = (window as any).Piixpal?._k;
      // recolour the crowd before it draws (falls back to piixpal's own colours if this ever changes)
      const colors: string[] | undefined = kit?.CROWD_COLORS;
      if (Array.isArray(colors) && colors.length) colors.splice(0, colors.length, ...CROWD_PALETTE);
      addMultilineSupport(kit?.PiixCrowdElement);
      styleLayer(kit);
      return kit;
    });
    core.catch(() => {
      core = null; // let a later card try again
    });
  }
  return core;
}

/** The engine plus the given pals (each is a 1–4 KB file that plugs into the engine). */
export async function loadPiixpal(...pals: PalName[]) {
  const kit = await loadPiixpalCore();
  await Promise.all(pals.map((p) => PALS[p]()));
  return kit;
}

declare global {
  namespace JSX {
    interface IntrinsicElements {
      "piix-crowd": React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & {
        mode?: "crowd" | "swarm" | "form";
        text?: string;
        count?: number;
        scale?: number;
      };
      "piix-pal": React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & {
        pal?: string;
        on?: string;
        do?: string;
        at?: number | string;
        scale?: number;
        hue?: number;
        edge?: "text" | "box";
        speed?: number;
        energy?: number;
        length?: number;
        count?: number;
      };
    }
  }
}
