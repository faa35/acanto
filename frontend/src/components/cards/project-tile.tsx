"use client";

import Image from "next/image";
import cn from "classnames";
import { FiArrowUpRight } from "react-icons/fi";
import CardWrapper from "./card-wrapper";
import SendmessageIcon from "@/components/lottie-ui/send-message";
import { useActive } from "@/lib/use-active";
import { GITHUB_REPOS, type Project } from "@/data/projects";

function Tag({ children }: { children: React.ReactNode }) {
  return (
    <span className="whitespace-nowrap border border-[var(--border)] bg-[var(--surface)] px-2 py-[3px] text-[11px] leading-none text-[var(--text)]">
      {children}
    </span>
  );
}

/**
 * One project on /projects: the screenshot in a thin frame (muted like the album cover),
 * with the kind + name underneath. Hovering brightens the screenshot, slides the tech tags up
 * and plays the paper plane; the whole tile opens the repo.
 * `featured` = the big 2×2 tile, which always shows its tags.
 */
export default function ProjectTile({ project, featured = false }: { project: Project; featured?: boolean }) {
  const { ref, active, handlers } = useActive<HTMLAnchorElement>();
  const shown = project.tags.slice(0, featured ? 7 : 3);
  const extra = project.tags.length - shown.length;

  const tags = (
    <>
      {shown.map((t) => (
        <Tag key={t}>{t}</Tag>
      ))}
      {extra > 0 && <Tag>+{extra}</Tag>}
    </>
  );

  return (
    <CardWrapper className="media-card">
      <a
        ref={ref}
        {...handlers}
        href={project.link}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${project.name} on GitHub`}
        className={cn("flex h-full w-full flex-col [container-type:inline-size]", featured ? "gap-5 p-5 sm:p-6" : "gap-3 p-4")}
      >
        {/* ---------- screenshot ---------- */}
        <div className="relative min-h-0 flex-1 border-2 border-[var(--border)] bg-[var(--panel)] p-[4px]">
          <div className="relative h-full w-full overflow-hidden">
            <Image
              src={project.image}
              alt={`${project.name} screenshot`}
              fill
              sizes={featured ? "(max-width: 699px) 100vw, 50vw" : "(max-width: 699px) 50vw, 25vw"}
              className="media-muted object-cover object-top"
            />
          </div>

          {/* small tiles: tags slide up over the bottom of the screenshot */}
          {!featured && (
            <div
              className={cn(
                // (hidden on phones: the tiles are too small for tags over the screenshot)
                "pointer-events-none absolute inset-x-[4px] bottom-[4px] flex flex-wrap gap-1 p-2 transition-all duration-500 ease-out max-[699px]:hidden",
                active ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
              )}
            >
              {tags}
            </div>
          )}
        </div>

        {/* ---------- kind + name ---------- */}
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="whitespace-nowrap text-[10px] uppercase tracking-[0.14em] text-[var(--muted)] sm:text-[11px] sm:tracking-[0.18em]">
              {project.kind}
            </p>
            <p
              className={cn(
                "mt-1 font-serif leading-[1.05] text-[var(--text)]",
                featured ? "text-[clamp(28px,6cqw,42px)]" : "line-clamp-2 text-[clamp(16px,8.6cqw,25px)]"
              )}
            >
              {project.name}
            </p>
            {featured && <div className="mt-3 flex flex-wrap gap-1.5">{tags}</div>}
          </div>
          <SendmessageIcon
            lottieName={`ProjectPlane-${project.slug}`}
            bare
            active={active}
            iconClassName={cn("shrink-0", featured ? "h-8 w-8" : "h-6 w-6")}
          />
        </div>
      </a>
    </CardWrapper>
  );
}

/** Last tile: everything else lives on GitHub (same style as the resume card). */
export function MoreProjectsTile() {
  const { ref, active, handlers } = useActive<HTMLAnchorElement>();

  return (
    <CardWrapper>
      <a
        ref={ref}
        {...handlers}
        href={GITHUB_REPOS}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="All my repositories on GitHub"
        className="flex h-full w-full flex-col justify-between p-5 [container-type:inline-size] sm:p-6"
      >
        <div>
          <p className="text-[12px] uppercase tracking-[0.2em] text-[var(--muted)]">Archive</p>
          <p className="mt-1 font-serif text-[clamp(26px,13cqw,40px)] leading-none text-[var(--text)]">More on GitHub</p>
        </div>
        <span
          className={cn(
            "inline-flex w-fit items-center gap-1 text-[13px] transition-colors duration-300",
            active ? "text-[var(--text)]" : "text-[var(--muted)]"
          )}
        >
          github.com/faa35
          <FiArrowUpRight className={cn("h-4 w-4 transition-transform duration-300", active && "-translate-y-0.5 translate-x-0.5")} />
        </span>
      </a>
    </CardWrapper>
  );
}
