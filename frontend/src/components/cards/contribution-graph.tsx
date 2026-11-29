"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import cn from "classnames";

type Day = { date: string; level: number; count: number } | null;
type Data = { total: number; weeks: Day[][] };

const GAP = 3; // px between squares
const MIN_CELL = 10; // squares never get smaller than this; narrower screens show fewer weeks
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const formatDay = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const plural = (n: number) => `${n} contribution${n === 1 ? "" : "s"}`;

/**
 * Fardin's GitHub contributions for the last year (from /api/github), drawn as pixel squares in the
 * site's colours: faint paper to full ink. It fills the width it's given (on narrow screens it shows
 * the most recent weeks that fit), draws in left to right the first time it scrolls into view, and
 * the line underneath reads out the day you hover. Colours live in globals.scss (.gh-*).
 */
export default function ContributionGraph() {
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [width, setWidth] = useState(0);
  const [inView, setInView] = useState(false);
  const [hover, setHover] = useState<Day>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/github")
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d: Data) => !cancelled && setData(d))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    const io = new IntersectionObserver(([entry]) => entry.isIntersecting && setInView(true), { threshold: 0.25 });
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, [failed]);

  const allWeeks = data?.weeks.length ?? 53;
  const count = Math.max(1, Math.min(allWeeks, Math.floor((width + GAP) / (MIN_CELL + GAP)) || allWeeks));
  const weeks = useMemo<Day[][]>(
    () => (data ? data.weeks.slice(-count) : Array.from({ length: count }, () => Array(7).fill(null))),
    [data, count]
  );

  // month names over the first week of each month (skipped when too close to the previous one)
  const months = useMemo(() => {
    const labels: { col: number; name: string }[] = [];
    let lastCol = -10;
    let lastMonth = -1;
    weeks.forEach((week, col) => {
      const first = week.find(Boolean);
      if (!first) return;
      const d = new Date(`${first.date}T00:00:00`);
      if (d.getMonth() !== lastMonth && col - lastCol >= 3) {
        labels.push({ col, name: MONTHS[d.getMonth()] });
        lastCol = col;
      }
      lastMonth = d.getMonth();
    });
    return labels;
  }, [weeks]);

  if (failed) return null;

  const readout = hover
    ? `${plural(hover.count)} · ${formatDay(hover.date)}`
    : data
      ? `${plural(data.total)} in the last year`
      : "Loading contributions…";

  return (
    <div ref={boxRef} className={cn("gh-graph", inView && data && "is-in")}>
      {/* month labels */}
      <div className="gh-grid mb-1.5" style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }} aria-hidden>
        {months.map((m) => (
          <span key={`${m.col}-${m.name}`} className="gh-month" style={{ gridColumn: `${m.col + 1} / span 3` }}>
            {m.name}
          </span>
        ))}
      </div>

      {/* the squares: one column per week, Sunday at the top */}
      <div
        className="gh-grid gh-days"
        role="img"
        aria-label={data ? `${plural(data.total)} on GitHub in the last year` : "GitHub contributions"}
        style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}
        onMouseLeave={() => setHover(null)}
      >
        {weeks.map((week, col) =>
          week.map((day, row) => (
            <span
              key={`${col}-${row}`}
              aria-hidden
              className={cn("gh-cell", !day && data && "is-empty")}
              data-l={day?.level ?? 0}
              style={{ ["--col" as string]: col }}
              onMouseEnter={() => day && setHover(day)}
            />
          ))
        )}
      </div>

      {/* readout + legend */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <p className="gh-readout" aria-live="polite">
          {readout}
        </p>
        <p className="gh-legend" aria-hidden>
          Less
          {[0, 1, 2, 3, 4].map((l) => (
            <span key={l} className="gh-cell is-legend" data-l={l} />
          ))}
          More
        </p>
      </div>
    </div>
  );
}
