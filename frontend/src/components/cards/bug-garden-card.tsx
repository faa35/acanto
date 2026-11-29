"use client";

import { useEffect, useState } from "react";
import CardWrapper from "./card-wrapper";
import { loadPiixpal } from "@/lib/piixpal";

/**
 * "The bugs live here": a little piixpal scene for the top-right tall card.
 *  - Thread, a spider, dangles from the top edge (zips up when you reach for it);
 *  - Bitbug crawls back and forth along a ground line at the bottom (cursor-shy, flips when poked).
 * Pals draw on piixpal's own layer above the page and only catch clicks on themselves;
 * on the dark theme they get a thin cream outline (lib/piixpal.ts + globals.scss).
 */
const BugGardenCard = () => {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadPiixpal("thread", "bitbug")
      .then(() => !cancelled && setReady(true))
      .catch((error) => console.error("Could not load piixpal:", error));
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <CardWrapper>
      <div className="relative h-full w-full">
        {/* the spider's anchor: a zero-height strip along the top edge */}
        <div className="absolute inset-x-0 top-0 h-0">{ready && <piix-pal pal="thread" at={0.74} length={120} />}</div>

        {/* caption */}
        <div className="pointer-events-none absolute left-6 top-1/2 -translate-y-1/2 pr-6">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[var(--muted)]">Not in prod</p>
          <p className="mt-1.5 font-serif text-[30px] leading-[1.05] text-[var(--text)]">The bugs live here.</p>
        </div>

        {/* ground line the beetle walks along (amber instead of lime, to match the site) */}
        <div className="absolute inset-x-6 bottom-10 h-[2px] rounded-full bg-[var(--border)]">
          {ready && <piix-pal pal="bitbug" edge="box" hue={325} />}
        </div>
      </div>
    </CardWrapper>
  );
};

export default BugGardenCard;
