"use client";

import { useEffect, useState } from "react";
import styles from "./grid.module.scss";
import BlurFade from "../magic-ui/blur-fade";
import { ProjectTile, MoreProjectsTile } from "@/components/cards";
import { PROJECTS } from "@/data/projects";
import { PERCH, loadPiixpal } from "@/lib/piixpal";

/**
 * /projects: same width and top edge as the home grid. Every project gets the same big
 * square tile (two per row on desktop, one per row on phones), followed by a full-width
 * "More on GitHub" strip. (Non-technical work lives on /beyond-the-code.)
 * Pip, a little piixpal bird, perches on the screenshot frames ([data-perch]); hover the card it's
 * sitting on and it flies to the next or previous card, so you can chase it to the last project.
 * Bitbug, an (amber) piixpal beetle, crawls along the letters of the "More on GitHub" title
 * ([data-bug-home]): it hops across the spaces, runs off when your cursor gets close and flips
 * over when poked. A bug on GitHub, the strip's "1 open issue".
 */
const ProjectsGrid = () => {
  const [palsReady, setPalsReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadPiixpal("pip", "bitbug")
      .then(() => !cancelled && setPalsReady(true))
      .catch((error) => console.error("Could not load piixpal:", error));
    return () => {
      cancelled = true;
    };
  }, []);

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
      {palsReady && (
        <>
          <piix-pal pal="pip" on="[data-perch]" do={PERCH} />
          <piix-pal pal="bitbug" on="[data-bug-home]" hue={325} scale={2} />
        </>
      )}
    </div>
  );
};

export default ProjectsGrid;
