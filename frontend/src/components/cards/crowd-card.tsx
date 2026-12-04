"use client";

import { PointerEvent, useEffect, useRef, useState } from "react";
import CardWrapper from "./card-wrapper";
import { loadPiixpalCore } from "@/lib/piixpal";

/** Vancouver time as "03" / "42" / "PM", refreshed a few times a minute. */
function useVancouverTime() {
  const [time, setTime] = useState<{ h: string; m: string; period: string } | null>(null);
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "America/Vancouver",
    });
    const tick = () => {
      const parts = fmt.formatToParts(new Date());
      const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
      setTime({ h: get("hour"), m: get("minute"), period: get("dayPeriod").toUpperCase() });
    };
    tick();
    const id = setInterval(tick, 10_000);
    return () => clearInterval(id);
  }, []);
  return time;
}

/**
 * A clock made of people: a piixpal crowd spells the current time in Vancouver in big pixel digits,
 * people shoulder to shoulder, one per pixel (the layout lives in lib/piixpal.ts). When the minute changes, only the digit
 * that changed rearranges: people walk to the new pixels, newcomers drop in, spares vanish.
 * Hover and they swarm the cursor; leave and they go back to being a clock. Grab one and throw it,
 * or click the floor to knock them flying. (Loading + the site's tweaks live in lib/piixpal.ts.)
 */
const CrowdCard = () => {
  const boxRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<"form" | "swarm">("form");
  const [tall, setTall] = useState(true);
  const time = useVancouverTime();

  useEffect(() => {
    let cancelled = false;
    loadPiixpalCore()
      .then(() => !cancelled && setReady(true))
      .catch((error) => console.error("Could not load piixpal:", error));
    return () => {
      cancelled = true;
    };
  }, []);

  // tall or square card (desktop, tablet): hours over minutes, which gives the biggest digits; wide card (phones): one line
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setTall(height > width * 0.85);
    });
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  const text = time ? (tall ? `${time.h}\n${time.m}` : `${time.h}:${time.m}`) : "";

  const onEnter = (e: PointerEvent) => {
    if (e.pointerType !== "touch") setMode("swarm");
  };

  return (
    <CardWrapper>
      <div ref={boxRef} className="relative h-full w-full" onPointerEnter={onEnter} onPointerLeave={() => setMode("form")}>
        {ready && time && (
          <piix-crowd
            mode={mode}
            text={text}
            count={200} // a starting crowd: it grows or shrinks to exactly one person per pixel of the time
            scale={2}
            aria-label={`The time in Vancouver, ${time.h}:${time.m} ${time.period}, made of tiny pixel people`}
            // pan-y: on phones a swipe that starts on the crowd still scrolls the page
            style={{ position: "absolute", inset: 0, height: "100%", touchAction: "pan-y" }}
          />
        )}
        <p className="pointer-events-none absolute left-5 top-4 text-[11px] uppercase tracking-[0.22em] text-[var(--muted)]">
          Vancouver{time ? ` · ${time.period}` : ""}
        </p>
        <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-[10px] uppercase tracking-[0.22em] text-[var(--muted)]">
          grab · throw · click
        </p>
      </div>
    </CardWrapper>
  );
};

export default CrowdCard;
