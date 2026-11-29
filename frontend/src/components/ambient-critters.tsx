"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { loadPiixpal } from "@/lib/piixpal";

const SHOW_MS = 22_000; // how long they hang around
const AWAY_MIN_MS = 30_000; // then they're gone for 30–60 s
const AWAY_MAX_MS = 60_000;
const FIRST_VISIT_MS = 4_000;

/**
 * Little visitors in the background (in the empty sidebar on desktop, by the footer on
 * phones/tablets): fireflies on the dark theme, a bumblebee on the light theme. They drop by
 * once in a while, stay a bit, then leave. They react to the cursor and only catch clicks on
 * themselves. Skipped entirely for people who prefer reduced motion.
 */
export default function AmbientCritters() {
  const { resolvedTheme } = useTheme();
  const [ready, setReady] = useState(false);
  const [visiting, setVisiting] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cancelled = false;
    loadPiixpal("fireflies", "bumble")
      .then(() => !cancelled && setReady(true))
      .catch((error) => console.error("Could not load piixpal:", error));
    return () => {
      cancelled = true;
    };
  }, []);

  // arrive, stay a while, leave, come back later
  useEffect(() => {
    if (!ready) return;
    let timer: ReturnType<typeof setTimeout>;
    const arrive = () => {
      setVisiting(true);
      timer = setTimeout(leave, SHOW_MS);
    };
    const leave = () => {
      setVisiting(false);
      timer = setTimeout(arrive, AWAY_MIN_MS + Math.random() * (AWAY_MAX_MS - AWAY_MIN_MS));
    };
    timer = setTimeout(arrive, FIRST_VISIT_MS);
    return () => clearTimeout(timer);
  }, [ready]);

  if (!ready || !resolvedTheme) return null;
  const night = resolvedTheme === "dark";

  return (
    <div aria-hidden className="ambient-host">
      {visiting && (night ? <piix-pal key="night" pal="fireflies" count={7} /> : <piix-pal key="day" pal="bumble" />)}
    </div>
  );
}
