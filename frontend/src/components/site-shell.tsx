"use client";

import Link from "next/link";
import cn from "classnames";
import { ReactNode, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { FiArrowUpRight } from "react-icons/fi";
import SunIcon from "./lottie-ui/sun-icon";
import MoonIcon from "./lottie-ui/moon-icon";
import { Footer, AiChatButton } from "@/components/cards";
import AmbientCritters from "./ambient-critters";

const LINKS = [
  { href: "/projects", label: "Projects" },
  { href: "/beyond-the-code", label: "Beyond the Code" },
];

// the phone / tablet menu also lists Home (on desktop the name at the top of the sidebar is the home link)
const MENU_LINKS = [{ href: "/", label: "Home" }, ...LINKS];

const isActive = (pathname: string | null, href: string) =>
  href === "/" ? pathname === "/" : !!pathname?.startsWith(href);

/** Sun / moon switch (the same animated icons as before), used in the sidebar and the phone menu. */
function ThemeSwitch({ id }: { id: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const isLight = mounted && resolvedTheme === "light";

  return (
    <div className="relative flex w-fit items-center rounded-full border-2 border-[var(--border)] p-1">
      <span
        aria-hidden
        className={cn(
          "absolute bottom-1 top-1 w-11 rounded-full bg-[var(--panel)] transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]",
          isLight ? "translate-x-0" : "translate-x-11"
        )}
      />
      <button
        type="button"
        aria-label="Light theme"
        aria-pressed={isLight}
        onClick={() => setTheme("light")}
        className="relative z-10 flex h-10 w-11 items-center justify-center"
      >
        {/* icons depend on the theme, so only draw them after mount (avoids a hydration mismatch) */}
        <span className="scale-[0.8]">{mounted && <SunIcon name={`SunIcon-${id}`} />}</span>
      </button>
      <button
        type="button"
        aria-label="Dark theme"
        aria-pressed={!isLight}
        onClick={() => setTheme("dark")}
        className="relative z-10 flex h-10 w-11 items-center justify-center"
      >
        <span className="scale-[0.8]">{mounted && <MoonIcon name={`MoonIcon-${id}`} />}</span>
      </button>
    </div>
  );
}

function Brand() {
  return (
    <Link href="/" className="group flex items-center gap-2.5" aria-label="Siuuu, home">
      <img
        src="/discord/avatar.png"
        alt=""
        className="media-muted h-7 w-7 rounded-full border-2 border-[var(--border)] object-cover"
      />
      <span className="text-[24px] leading-none text-[var(--text)]">Siuuu</span>
    </Link>
  );
}

/** Desktop sidebar links. */
function NavLinks({ className }: { className?: string }) {
  const pathname = usePathname();
  return (
    <nav className={className}>
      {LINKS.map((l) => {
        const active = isActive(pathname, l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "text-[19px] leading-none transition-colors duration-300",
              active ? "text-[var(--text)]" : "text-[var(--muted)] hover:text-[var(--text)]"
            )}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * Phone / tablet header: the name on the left, a menu button on the right. The menu drops down
 * under the header like the desktop sidebar: big serif links, then the theme switch.
 */
function MobileHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // close on navigation and on Escape; don't let the page scroll behind the open menu
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-50 -mx-4 mb-9 sm:-mx-8 min-[1024px]:hidden">
      <div className="relative z-10 flex h-16 items-center justify-between border-b-2 border-[var(--border)] bg-[var(--bg)] px-4 sm:px-8">
        <Brand />
        <button
          type="button"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="site-menu"
          onClick={() => setOpen((o) => !o)}
          className="relative flex h-10 w-10 items-center justify-center border-2 border-[var(--border)] transition-colors duration-300 hover:border-[var(--border-strong)]"
        >
          {/* two bars that cross into an X */}
          <span
            aria-hidden
            className={cn(
              "absolute h-[2px] w-[18px] rounded-full bg-[var(--text)] transition-transform duration-300",
              open ? "rotate-45" : "-translate-y-[4px]"
            )}
          />
          <span
            aria-hidden
            className={cn(
              "absolute h-[2px] w-[18px] rounded-full bg-[var(--text)] transition-transform duration-300",
              open ? "-rotate-45" : "translate-y-[4px]"
            )}
          />
        </button>
      </div>

      {open && (
        <>
          {/* backdrop: tap anywhere else to close */}
          <button
            type="button"
            aria-label="Close menu"
            tabIndex={-1}
            onClick={() => setOpen(false)}
            className="fixed inset-0 top-16 cursor-default bg-black/30 animate-[menu-fade_0.2s_ease-out]"
          />
          <nav
            id="site-menu"
            aria-label="Site"
            className="absolute inset-x-0 top-full border-b-2 border-[var(--border)] bg-[var(--bg)] px-4 pb-6 pt-2 animate-[menu-in_0.25s_ease-out] sm:px-8"
          >
            <ul>
              {MENU_LINKS.map((l) => {
                const active = isActive(pathname, l.href);
                return (
                  <li key={l.href} className="border-b border-[var(--border)]">
                    <Link
                      href={l.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setOpen(false)}
                      className={cn(
                        "flex items-center justify-between py-4 font-serif text-[30px] leading-none transition-colors duration-300",
                        active ? "text-[var(--text)]" : "text-[var(--muted)] hover:text-[var(--text)]"
                      )}
                    >
                      {l.label}
                      {active ? (
                        <span aria-hidden className="h-2 w-2 rounded-full bg-[var(--text)]" />
                      ) : (
                        <FiArrowUpRight aria-hidden className="h-5 w-5" />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="mt-5 flex items-center justify-between">
              <span className="text-[12px] uppercase tracking-[0.2em] text-[var(--muted)]">Theme</span>
              <ThemeSwitch id="menu" />
            </div>
          </nav>
        </>
      )}
    </header>
  );
}

/**
 * Page frame like the old site: a quiet sidebar on the left (name, links,
 * theme switch at the bottom) and the content grid on the right.
 * On phones and tablets the sidebar becomes a header with a menu.
 */
export default function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[1360px] px-4 sm:px-8 min-[1024px]:grid min-[1024px]:grid-cols-[180px_minmax(0,1fr)] min-[1024px]:gap-10 min-[1280px]:grid-cols-[220px_minmax(0,1fr)]">
      {/* sidebar (desktop) */}
      <aside className="hidden min-[1024px]:block">
        {/* fixed to the screen: the name, links, theme switch and the background critters never scroll,
            only the cards do (left is left to auto, so it sits exactly where its grid column is) */}
        <div className="fixed top-0 flex h-screen w-[180px] flex-col justify-between py-12 min-[1280px]:w-[220px]">
          <div className="flex flex-col gap-5">
            <Brand />
            <NavLinks className="flex flex-col gap-3.5 pl-[38px]" />
          </div>
          <ThemeSwitch id="side" />
        </div>
      </aside>

      {/* header + menu (phones / tablets) */}
      <MobileHeader />

      <div className="relative min-w-0 min-[1024px]:pt-12">
        {children}
        <Footer />
        {/* background visitors: by the footer on phones/tablets, in the empty sidebar on desktop */}
        <AmbientCritters />
      </div>

      <AiChatButton />
    </div>
  );
}
