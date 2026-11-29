"use client";

import styles from "./grid.module.scss";
import BlurFade from "../magic-ui/blur-fade";
import { ProjectTile, MoreProjectsTile } from "@/components/cards";
import { PROJECTS } from "@/data/projects";

/**
 * /projects: same width and top edge as the home grid. Every project gets the same big
 * square tile (two per row on desktop, one per row on phones), followed by a full-width
 * "More on GitHub" strip. (Non-technical work lives on /beyond-the-code.)
 */
const ProjectsGrid = () => {
  return (
    <div className={styles.homeWrap}>
      <main className={styles.projects}>
        {PROJECTS.map((p, i) => (
          <div key={p.slug} className={styles.tile}>
            <BlurFade delay={0.02 + i * 0.05} yOffset={20} blur="6px">
              <ProjectTile project={p} />
            </BlurFade>
          </div>
        ))}
        <div className={`${styles.tile} ${styles.more}`}>
          <BlurFade delay={0.02 + PROJECTS.length * 0.05} yOffset={20} blur="6px">
            <MoreProjectsTile />
          </BlurFade>
        </div>
      </main>
    </div>
  );
};

export default ProjectsGrid;
