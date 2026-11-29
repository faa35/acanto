"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { HOVER, loadPiixpal } from "@/lib/piixpal";

/**
 * Little companions living in the background (the empty sidebar on desktop, by the footer on
 * phones/tablets), always there: fireflies on the dark theme, three bumblebees on the light theme.
 *  - the bees drift slowly inside their spot on their own paths, look at you when you come close and
 *    react to a poke with one of several little animations (the "site-hover" movement in
 *    lib/piixpal.ts: they never chase the cursor);
 *  - the fireflies blink and drift around their spot, gather round the cursor when it's right next
 *    to them, and scatter when poked.
 * They only catch clicks on themselves.
 */
export default function AmbientCritters() {
  const { resolvedTheme } = useTheme();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadPiixpal("fireflies", "bumble")
      .then(() => !cancelled && setReady(true))
      .catch((error) => console.error("Could not load piixpal:", error));
    return () => {
      cancelled = true;
    };
  }, []);

  if (!ready || !resolvedTheme) return null;
  const night = resolvedTheme === "dark";

  return (
    <div aria-hidden className="ambient-host">
      {night ? (
        <piix-pal key="night" pal="fireflies" count={6} />
      ) : (
        // three bees, each on its own flight path; the last one is a smaller baby bee
        [0, 1, 2].map((lane) => <piix-pal key={`bee-${lane}`} pal="bumble" do={HOVER} lane={lane} scale={lane === 2 ? 2 : 3} />)
      )}
    </div>
  );
}
