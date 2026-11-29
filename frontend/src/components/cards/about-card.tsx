"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import CardWrapper from "@/components/cards/card-wrapper";
import SendmessageIcon from "@/components/lottie-ui/send-message";
import { loadPiixpal } from "@/lib/piixpal";

/**
 * Lives in the original bio box: name, short bio and the two buttons, the same on every screen
 * size (the buttons hide themselves with a container query if the box is ever too short).
 */
const AboutCard = () => {
  const [touchHover, setTouchHover] = useState(false);
  const [projectsHover, setProjectsHover] = useState(false);
  const [lurkReady, setLurkReady] = useState(false);

  // Lurk (piixpal) peeks over the top edge of this card; its eyes follow you from a safe distance
  useEffect(() => {
    let cancelled = false;
    loadPiixpal("lurk")
      .then(() => !cancelled && setLurkReady(true))
      .catch((error) => console.error("Could not load piixpal:", error));
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <CardWrapper>
      <div className="h-full w-full [container-type:size]">
        {lurkReady && <piix-pal pal="lurk" at={0.86} />}
        <div className="relative flex h-full flex-col justify-center gap-4 px-6 py-5 sm:px-8">
          {/* decorative rings */}
          <div
            aria-hidden
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border border-[var(--border)] opacity-70"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 animate-[spin_40s_linear_infinite] rounded-full border border-dashed border-[var(--border)] opacity-70"
          />

          <div className="relative">
            <h1 className="font-silka text-[34px] font-medium leading-[0.95] tracking-[-0.03em] text-[var(--text)] sm:text-[46px]">
              Fardin{" "}
              <span className="font-serif text-[38px] font-normal italic tracking-normal text-[var(--accent)] sm:text-[52px]">
                Abdulla
              </span>
            </h1>
            <p className="mt-3 max-w-[60ch] text-[13px] leading-relaxed text-[var(--muted)] sm:text-[14px]">
              I&apos;m passionate about <span className="text-[var(--text)]">full-stack development</span>,{" "}
              <span className="text-[var(--text)]">artificial intelligence</span>, and{" "}
              <span className="text-[var(--text)]">data science</span>. Currently pursuing my Bachelor&apos;s degree in
              CS at <span className="text-[var(--text)]">Simon Fraser University</span>.
            </p>
          </div>

          <div className="relative flex flex-wrap gap-2.5 [@container(max-height:230px)]:hidden">
            <Link
              href="/projects"
              onMouseEnter={() => setProjectsHover(true)}
              onMouseLeave={() => setProjectsHover(false)}
              className="inline-flex items-center gap-2 rounded-full bg-[var(--text)] py-2 pl-5 pr-3 text-[13px] font-semibold text-[var(--bg)] transition-transform duration-300 hover:-translate-y-0.5"
            >
              View projects
              <SendmessageIcon lottieName="SendMessageIconProjects" bare invert active={projectsHover} iconClassName="h-6 w-6" />
            </Link>
            <a
              href="mailto:abdullafardin2202@gmail.com"
              onMouseEnter={() => setTouchHover(true)}
              onMouseLeave={() => setTouchHover(false)}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] py-2 pl-5 pr-3 text-[13px] font-semibold text-[var(--text)] transition-colors duration-300 hover:bg-[var(--accent-soft)]"
            >
              Get in touch
              <SendmessageIcon lottieName="SendMessageIconTouch" bare active={touchHover} iconClassName="h-6 w-6" />
            </a>
          </div>
        </div>
      </div>
    </CardWrapper>
  );
};

export default AboutCard;
