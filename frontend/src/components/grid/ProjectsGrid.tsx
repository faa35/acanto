"use client";

import styles from "./grid.module.scss";
import BlurFade from "../magic-ui/blur-fade";
import { ProjectTile, MoreProjectsTile } from "@/components/cards";
import { PROJECTS } from "@/data/projects";

/**
 * /projects: same grid as the home page (same columns, square cells, gaps and top edge).
 * The featured project takes a 2×2 tile, the rest are single squares, and the last tile
 * links to the rest of GitHub, so everything fits in about one screen.
 */
const ProjectsGrid = () => {
  const featured = PROJECTS.find((p) => p.featured);
  const rest = PROJECTS.filter((p) => p !== featured);

  return (
    <div className={styles.homeWrap}>
      <main className={styles.projects}>
        {featured && (
          <div className={`${styles.tile} ${styles.featured}`}>
            <BlurFade delay={0.02} yOffset={20} blur="6px">
              <ProjectTile project={featured} featured />
            </BlurFade>
          </div>
        )}
        {rest.map((p, i) => (
          <div key={p.slug} className={styles.tile}>
            <BlurFade delay={0.06 + i * 0.04} yOffset={20} blur="6px">
              <ProjectTile project={p} />
            </BlurFade>
          </div>
        ))}
        <div className={styles.tile}>
          <BlurFade delay={0.06 + rest.length * 0.04} yOffset={20} blur="6px">
            <MoreProjectsTile />
          </BlurFade>
        </div>
      </main>
    </div>
  );
};

export default ProjectsGrid;
