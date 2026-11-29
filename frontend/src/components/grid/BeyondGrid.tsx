"use client";

import styles from "./grid.module.scss";
import BlurFade from "../magic-ui/blur-fade";
import { StoryTile } from "@/components/cards";
import { OTHER_PROJECTS } from "@/data/projects";

/**
 * /beyond-the-code: non-technical work (research, writing, storytelling).
 * Same width and top edge as the home grid; one wide card per project.
 */
const BeyondGrid = () => {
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
    </div>
  );
};

export default BeyondGrid;
