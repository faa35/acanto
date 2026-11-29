"use client";

import { useEffect, useState } from "react";
import styles from "./grid.module.scss";
import BlurFade from "../magic-ui/blur-fade";
import { StoryTile } from "@/components/cards";
import { OTHER_PROJECTS } from "@/data/projects";
import { loadPiixpal } from "@/lib/piixpal";

/**
 * /beyond-the-code: non-technical work (research, writing, storytelling).
 * Same width and top edge as the home grid; one wide card per project.
 * Moss, a little piixpal mushroom, sits on the straight line below the cards (the footer's top
 * border) reading its book; poke it three times and it gets annoyed.
 */
const BeyondGrid = () => {
  const [mossReady, setMossReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadPiixpal("moss")
      .then(() => !cancelled && setMossReady(true))
      .catch((error) => console.error("Could not load piixpal:", error));
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className={styles.homeWrap}>
      <main className={styles.beyond}>
        {OTHER_PROJECTS.map((s, i) => (
          <div key={s.slug} className={styles.tile}>
            <BlurFade delay={0.02 + i * 0.05} yOffset={20} blur="6px">
              <StoryTile story={s} />
            </BlurFade>
          </div>
        ))}
      </main>
      {mossReady && <piix-pal pal="moss" on="footer" edge="box" at={0.84} />}
    </div>
  );
};

export default BeyondGrid;
