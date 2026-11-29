import { NextResponse } from "next/server";

/**
 * Fardin's GitHub contribution calendar (the last year), for the "More on GitHub" strip.
 * Read from GitHub's public calendar page (no token needed) and cached for 12 hours, so GitHub is
 * asked at most a couple of times a day however many people visit.
 *
 * Response: { user, total, weeks } where weeks[w][d] is { date, level (0–4), count } for weekday d
 * (0 = Sunday), or null for days outside the range.
 */
export const revalidate = 43200; // 12 h

const USER = process.env.GITHUB_USERNAME || "faa35";

type Day = { date: string; level: number; count: number };

export async function GET() {
  try {
    const res = await fetch(`https://github.com/users/${USER}/contributions`, {
      headers: { "User-Agent": "acanto7-portfolio (contribution graph)" },
      next: { revalidate },
    });
    if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
    const html = await res.text();

    // tooltips hold the exact counts: "4 contributions on April 5th." / "No contributions on …"
    const counts = new Map<string, number>();
    for (const m of Array.from(html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g))) {
      const n = /^(\d[\d,]*)\s+contribution/.exec(m[2].trim());
      counts.set(m[1], n ? Number(n[1].replace(/,/g, "")) : 0);
    }

    // day cells: id="contribution-day-component-<weekday>-<week>"
    const weeks: (Day | null)[][] = [];
    for (const m of Array.from(html.matchAll(/<td\b[^>]*class="ContributionCalendar-day"[^>]*>/g))) {
      const attrs = Object.fromEntries(Array.from(m[0].matchAll(/([\w-]+)="([^"]*)"/g)).map((a) => [a[1], a[2]]));
      const pos = /contribution-day-component-(\d+)-(\d+)/.exec(attrs.id || "");
      if (!pos || !attrs["data-date"]) continue;
      const weekday = Number(pos[1]);
      const week = Number(pos[2]);
      (weeks[week] ||= Array(7).fill(null))[weekday] = {
        date: attrs["data-date"],
        level: Math.max(0, Math.min(4, Number(attrs["data-level"]) || 0)),
        count: counts.get(attrs.id) ?? 0,
      };
    }
    const cleaned = weeks.filter(Boolean).map((w) => Array.from({ length: 7 }, (_, d) => w[d] ?? null));
    if (!cleaned.length) throw new Error("No contribution days found");

    // use GitHub's own headline number ("167 contributions in the last year") so it matches the profile
    const headline = /([\d,]+)\s+contributions?\s+in the last year/.exec(html.replace(/\s+/g, " "));
    const total = headline ? Number(headline[1].replace(/,/g, "")) : cleaned.flat().reduce((sum, d) => sum + (d?.count || 0), 0);
    return NextResponse.json(
      { user: USER, total, weeks: cleaned },
      { headers: { "Cache-Control": "public, s-maxage=43200, stale-while-revalidate=86400" } }
    );
  } catch (error) {
    console.error("GitHub contributions:", error);
    return NextResponse.json({ error: "Couldn't load contributions" }, { status: 502 });
  }
}
