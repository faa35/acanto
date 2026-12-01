"use client";

import CardWrapper from "@/components/cards/card-wrapper";
import React, { CSSProperties, useEffect, useRef, useState } from "react";
import cn from "classnames";
import { FaSpotify } from "react-icons/fa";
import { useActive } from "@/lib/use-active";
import MusicNotes from "./music-notes";

interface Song {
  songName: string;
  artistName: string;
  albumName: string;
  albumArtUrl: string;
  trackUrl: string;
  isNowPlaying: boolean;
  playedAt: number | null;
  durationMs: number | null; // only for the song playing right now
  startedAt: number | null; // when it started (ms), so the bar can move on its own between checks
}

function timeAgo(ts: number) {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function Equalizer({ playing, green }: { playing: boolean; green: boolean }) {
  return (
    <span className="flex h-3 items-end gap-[2px]" aria-hidden>
      {[0.9, 0.6, 1.1, 0.75].map((dur, i) => (
        <span
          key={i}
          className={cn("eq-bar w-[3px] rounded-full transition-colors duration-300", green ? "bg-[#1db954]" : "bg-[var(--text)]")}
          style={
            {
              height: "100%",
              animationDuration: `${dur}s`,
              animationPlayState: playing ? "running" : "paused",
              transform: playing ? undefined : `scaleY(${[0.4, 0.7, 0.3, 0.55][i]})`,
            } as CSSProperties
          }
        />
      ))}
    </span>
  );
}

const clock = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; // 00:47
};

/**
 * How far into the song: 00:47 ━━━━──── 02:33, like Spotify's own bar. It works the position out from
 * when the song started, so it moves every second without asking the server. Once the song should
 * have ended it asks for the next one (again every few seconds until Spotify has moved on), and a
 * repeat or a skip just jumps the bar to the new spot.
 */
function ProgressBar({ startedAt, durationMs, green, onEnd }: { startedAt: number; durationMs: number; green: boolean; onEnd: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  const lastAsked = useRef(0);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const elapsed = Math.min(durationMs, Math.max(0, now - startedAt));
  useEffect(() => {
    if (now - startedAt > durationMs + 1500 && now - lastAsked.current > 4000) {
      lastAsked.current = now;
      onEnd();
    }
  }, [now, startedAt, durationMs, onEnd]);

  const pct = (elapsed / durationMs) * 100;
  return (
    // on wide cards the bar also uses the space kept free under the Spotify logo (the text column's right padding)
    <div className="-mr-10 mt-4 flex items-center gap-2.5 text-[11px] tabular-nums text-[var(--muted)] [@container(min-height:360px)]:mr-0">
      <span>{clock(elapsed)}</span>
      <div
        role="progressbar"
        aria-label="Song progress"
        aria-valuemin={0}
        aria-valuemax={Math.round(durationMs / 1000)}
        aria-valuenow={Math.round(elapsed / 1000)}
        aria-valuetext={`${clock(elapsed)} of ${clock(durationMs)}`}
        className="relative h-[3px] flex-1 bg-[var(--border)]"
      >
        <div
          className={cn("absolute inset-y-0 left-0", green ? "bg-[#1db954]" : "bg-[var(--text)]")}
          style={{ width: `${pct}%`, transition: "width 1s linear, background-color .3s" }}
        />
        {/* a little square knob on hover, like Spotify's */}
        <span
          className={cn(
            "absolute top-1/2 h-[7px] w-[7px] -translate-x-1/2 -translate-y-1/2 bg-[var(--text)]",
            green ? "opacity-100" : "opacity-0"
          )}
          style={{ left: `${pct}%`, transition: "left 1s linear, opacity .3s" }}
        />
      </div>
      <span>{clock(durationMs)}</span>
    </div>
  );
}

/**
 * What Fardin is listening to, straight from Spotify: the song playing now, or the last one played.
 * Checks every 20 seconds while the tab is open (and right away when you come back to it).
 * While a song is playing, a progress bar shows how far into it he is.
 * The Spotify keys stay on the server: see src/app/api/spotify/route.ts
 */
const SpotifyCard = () => {
  const { ref, active, handlers } = useActive<HTMLDivElement>();
  const [profileUrl, setProfileUrl] = useState("https://open.spotify.com");
  const [song, setSong] = useState<Song | null>(null);
  const [failed, setFailed] = useState(false);
  const reload = useRef(() => {});

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      if (document.hidden) return; // no point asking while nobody's looking
      fetch("/api/spotify")
        .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
        .then((data) => {
          if (cancelled) return;
          if (data.profileUrl) setProfileUrl(data.profileUrl);
          if (data.track) setSong(data.track);
          setFailed(false);
        })
        .catch((error) => {
          console.error("Error fetching Spotify data:", error);
          if (!cancelled) setFailed(true);
        });
    };
    reload.current = load;
    load();
    const id = setInterval(load, 20_000);
    document.addEventListener("visibilitychange", load);
    return () => {
      cancelled = true;
      clearInterval(id);
      document.removeEventListener("visibilitychange", load);
    };
  }, []);

  const playing = !!song?.isNowPlaying || active;

  // Short box (desktop / tablet grid) = cover on the left, song on the right.
  // Tall box (phones) = cover on top, song underneath.
  // (Tailwind needs the full class names written out, hence the long `[@container(...)]:` prefixes.)
  return (
    <CardWrapper className="media-card">
      <div ref={ref} {...handlers} className="h-full w-full [container-type:size]">
        <div className="relative flex h-full flex-row gap-6 p-5 [@container(min-height:360px)]:flex-col [@container(min-height:360px)]:gap-0">
          {/* ---------- album cover in a thin frame ---------- */}
          <div className="relative aspect-square w-[min(42cqw,calc(100cqh-40px))] shrink-0 self-start [@container(min-height:360px)]:w-[min(58cqw,44cqh)]">
            <div className="media-muted relative h-full w-full border-2 border-[var(--border)] bg-[var(--panel)] p-[5px]">
              {song?.albumArtUrl ? (
                <img src={song.albumArtUrl} alt={`${song.albumName || song.songName} cover`} className="h-full w-full object-cover" />
              ) : (
                <div className={cn("flex h-full w-full items-center justify-center bg-[var(--pill)]", !song && !failed && "animate-pulse")}>
                  <FaSpotify className="h-10 w-10 text-[var(--muted)]" />
                </div>
              )}
            </div>
          </div>

          {/* ---------- song info ---------- */}
          <div className="relative z-[2] min-w-0 flex-1 pr-14 pt-1 [@container(min-height:360px)]:mt-auto [@container(min-height:360px)]:flex-none [@container(min-height:360px)]:pr-[118px] [@container(min-height:360px)]:pt-0">
            <p className="mb-1.5 flex items-center gap-2 overflow-hidden whitespace-nowrap text-[13px] text-[var(--muted)]">
              <Equalizer playing={playing} green={active} />
              {song?.isNowPlaying ? "Now playing" : "Last played"}
              {song && !song.isNowPlaying && song.playedAt && <span className="truncate opacity-70">· {timeAgo(song.playedAt)}</span>}
            </p>

            {song ? (
              <>
                <a
                  href={song.trackUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="line-clamp-2 font-serif text-[30px] leading-[1.08] text-[var(--text)] hover:underline [@container(min-height:360px)]:line-clamp-1 [@container(min-height:360px)]:text-[28px]"
                  title={song.songName}
                >
                  {song.songName}
                </a>
                <p className="mt-1.5 truncate text-[14px] text-[var(--muted)]">
                  by <span className="text-[var(--text)]">{song.artistName}</span>
                </p>
                {song.albumName && (
                  <p className="truncate text-[14px] text-[var(--muted)]">
                    on <span className="text-[var(--text)]">{song.albumName}</span>
                  </p>
                )}
                {/* only while a song is playing right now, not for "Last played" */}
                {song.isNowPlaying && song.durationMs && song.startedAt && (
                  <ProgressBar
                    key={song.trackUrl}
                    startedAt={song.startedAt}
                    durationMs={song.durationMs}
                    green={active}
                    onEnd={() => reload.current()}
                  />
                )}
              </>
            ) : failed ? (
              <p className="font-serif text-[22px] leading-tight text-[var(--text)]">Music is taking a break</p>
            ) : (
              <div className="flex flex-col gap-2 pt-1">
                <span className="h-6 w-3/4 animate-pulse bg-[var(--border-strong)]" />
                <span className="h-3 w-1/2 animate-pulse bg-[var(--border)]" />
                <span className="h-3 w-2/3 animate-pulse bg-[var(--border)]" />
              </div>
            )}
          </div>

          {/* ---------- Spotify logo (top-right) ---------- */}
          <a
            href={profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Open my Spotify"
            aria-label="Open my Spotify"
            className={cn(
              "absolute right-4 top-4 z-[3] flex h-11 w-11 items-center justify-center rounded-full transition-colors duration-300",
              active ? "bg-black text-[#1DB954]" : "bg-[var(--chip)] text-[var(--chip-fg)]"
            )}
          >
            <FaSpotify
              className={cn("h-11 w-11 transition-transform duration-300", active ? "scale-100" : "scale-[0.55]")}
            />
          </a>

          {/* ---------- music signs floating up from the bottom-right corner (draggable) ---------- */}
          <MusicNotes active={active} />
        </div>
      </div>
    </CardWrapper>
  );
};

export default SpotifyCard;
