"use client";

import { useEffect, useState } from "react";
import CardWrapper from "./card-wrapper";
import { loadPiixpal } from "@/lib/piixpal";

/**
 * The spider's card (top-right tall card on the home page): no text, just Thread, a piixpal spider
 * dangling from the top edge on its string (it zips up when you reach for it). The pal draws on
 * piixpal's own layer above the page and only catches clicks on itself; on the dark theme it gets a
 * thin cream outline (lib/piixpal.ts + globals.scss). The beetle that used to live here now crawls
 * on the "More on GitHub" strip on the projects page.
 */
const BugGardenCard = () => {
  const [ready, setReady] = useState(false);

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
        {/* the spider's anchor: a zero-height strip along the top edge */}
        <div className="absolute inset-x-0 top-0 h-0">{ready && <piix-pal pal="thread" at={0.74} length={120} />}</div>
      </div>
    </CardWrapper>
  );
};

export default BugGardenCard;
