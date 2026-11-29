"use client";

import { PointerEvent, useEffect, useRef, useState } from "react";
import CardWrapper from "./card-wrapper";

declare global {
  namespace JSX {
    interface IntrinsicElements {
      "piix-crowd": React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & {
        mode?: "crowd" | "swarm" | "form";
        text?: string;
        count?: number;
        scale?: number;
      };
    }
  }
}

// one letter per line: the tall card reads like a vertical sign
const WORD = "S\nI\nU\nU\nU";
const AGENTS = 170;

// warm colours that sit with the site's palette (instead of piixpal's bright defaults)
const PALETTE = ["#eee0c9", "#c8a97e", "#c4704f", "#8a9a5b", "#7f9cb0", "#a67f8e", "#d4a843", "#9fb59a"];

type Point = [number, number];

/**
 * piixpal's crowd only spells a single line, fitted to the stage width. This wraps its
 * word-layout step so text with line breaks is stacked line by line (centred), using the same
 * sampling and agent assignment as the original. Single-line text still goes to piixpal's own code,
 * and if a future version changes these internals the patch is skipped (it just spells one line).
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

    // fit the letters' actual edges (not the font's empty space) into the stage, leaving room at
    // the top for the sprites' heads and at the bottom for the hint, then hand out spots left to right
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
 * Tall card with a piixpal crowd (https://piixpal.dvkk.dev, MIT): tiny pixel people
 * spell S-I-U-U-U down the card in the site's pixel font. Hover and they swarm the cursor;
 * leave and they walk back into the word. Grab one and throw it, or click the floor to knock
 * them flying. Only piixpal's small engine is loaded (not the 133-component bundle), in the browser only.
 */
const CrowdCard = () => {
  const crowdRef = useRef<HTMLElement>(null);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<"form" | "swarm">("form");

  useEffect(() => {
    let cancelled = false;
    import("piixpal/core")
      .then(() => {
        const kit = (window as any).Piixpal?._k;
        // recolour the crowd before it draws (falls back to piixpal's own colours if this ever changes)
        const colors: string[] | undefined = kit?.CROWD_COLORS;
        if (Array.isArray(colors) && colors.length) colors.splice(0, colors.length, ...PALETTE);
        addMultilineSupport(kit?.PiixCrowdElement);
        if (!cancelled) setReady(true);
      })
      .catch((error) => console.error("Could not load piixpal:", error));
    return () => {
      cancelled = true;
    };
  }, []);

  // the word is laid out with the page font: redo it once the pixel font has loaded
  useEffect(() => {
    if (!ready) return;
    document.fonts?.ready.then(() => crowdRef.current?.setAttribute("text", WORD));
  }, [ready]);

  const onEnter = (e: PointerEvent) => {
    if (e.pointerType !== "touch") setMode("swarm");
  };

  return (
    <CardWrapper>
      <div className="relative h-full w-full" onPointerEnter={onEnter} onPointerLeave={() => setMode("form")}>
        {ready && (
          <piix-crowd
            ref={crowdRef}
            mode={mode}
            text={WORD}
            count={AGENTS}
            scale={2}
            aria-label="A crowd of tiny pixel people spelling SIUUU"
            style={{ position: "absolute", inset: 0, height: "100%", fontFamily: "var(--font-pixel)" }}
          />
        )}
        <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-[10px] uppercase tracking-[0.22em] text-[var(--muted)]">
          grab · throw · click
        </p>
      </div>
    </CardWrapper>
  );
};

export default CrowdCard;
