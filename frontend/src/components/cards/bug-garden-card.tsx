"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import CardWrapper from "./card-wrapper";
import SpiderWebs from "./spider-webs";
import { loadPiixpal } from "@/lib/piixpal";

/**
 * The spider's card (top-right tall card on the home page): no text, just Thread, a piixpal spider
 * dangling from the top edge on its string (it zips up when you reach for it). The pal draws on
 * piixpal's own layer above the page and only catches clicks on itself; on the dark theme it gets a
 * thin cream outline (lib/piixpal.ts + globals.scss). A pixel cobweb fills the bottom-left corner
 * (spider-webs.tsx): click a thread to break it, and the spider feels it. The beetle that used to live here now crawls on the
 * "More on GitHub" strip on the projects page.
 */
const BugGardenCard = () => {
  const [ready, setReady] = useState(false);
  const spider = useRef<HTMLElement & { poke?: () => void }>(null);
  const lastPoke = useRef(0);

  // breaking the web startles the spider (at most every 2 s, so it isn't yanked about)
  const feelWeb = useCallback(() => {
    if (Date.now() - lastPoke.current < 2000) return;
    lastPoke.current = Date.now();
    spider.current?.poke?.();
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadPiixpal("thread")
      .then(() => !cancelled && setReady(true))
      .catch((error) => console.error("Could not load piixpal:", error));
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <CardWrapper>
      <div className="relative h-full w-full">
        <SpiderWebs onBreak={feelWeb} />
        {/* the spider's anchor: a zero-height strip along the top edge */}
        <div className="absolute inset-x-0 top-0 h-0">
          {ready && <piix-pal ref={spider} pal="thread" at={0.74} length={120} />}
        </div>
      </div>
    </CardWrapper>
  );
};

export default BugGardenCard;
