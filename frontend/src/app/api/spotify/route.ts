import { NextResponse } from "next/server";

/**
 * What Fardin is listening to on Spotify, for the music card.
 *
 * Runs on the server (a Vercel function), so the Spotify keys never reach the browser. It signs in with
 * a long-lived refresh token (made once with `npm run spotify:token`) and swaps it for a short access
 * token whenever the old one runs out, so nothing expires every hour any more.
 *
 * Response: { profileUrl, track } where track is the song playing right now (isNowPlaying: true),
 * or else the paused or last played song, or null. A playing song also has durationMs and startedAt
 * (when it started, in this server's clock), so the card can move its progress bar on its own,
 * and the position stays right even when the answer comes from the short cache.
 *
 * Note: Spotify only lets this kind of app work while its owner has Premium.
 */
export const dynamic = "force-dynamic";

const TOKEN_URL = "https://accounts.spotify.com/api/token";
const API = "https://api.spotify.com/v1";

type Track = {
  songName: string;
  artistName: string;
  albumName: string;
  albumArtUrl: string;
  trackUrl: string;
  isNowPlaying: boolean;
  playedAt: number | null;
  durationMs: number | null;
  startedAt: number | null;
};

// kept between requests while the function stays warm
let access: { token: string; expires: number } | null = null;
let profileUrl = "";

class SpotifyError extends Error {}

async function accessToken(): Promise<string> {
  if (access && Date.now() < access.expires) return access.token;
  const id = process.env.SPOTIFY_CLIENT_ID;
  const secret = process.env.SPOTIFY_CLIENT_SECRET;
  const refresh = process.env.SPOTIFY_REFRESH_TOKEN;
  if (!id || !secret || !refresh) throw new SpotifyError("Spotify keys are not configured");

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: refresh }),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    // invalid_grant = the refresh token was revoked: run `npm run spotify:token` again
    throw new SpotifyError(`Spotify sign-in failed (${data.error || res.status})`);
  }
  access = { token: data.access_token, expires: Date.now() + (data.expires_in - 60) * 1000 };
  return access.token;
}

/** GET from the Web API; null for "204 No Content" (nothing playing). Retries once with a fresh token. */
async function spotify(path: string, retry = true): Promise<any> {
  const res = await fetch(`${API}${path}`, {
    headers: { Authorization: `Bearer ${await accessToken()}` },
    cache: "no-store",
  });
  if (res.status === 401 && retry) {
    access = null;
    return spotify(path, false);
  }
  if (res.status === 204) return null;
  if (!res.ok) {
    // 403 usually means Premium lapsed or the account isn't in the app's Users Management list
    throw new SpotifyError(`Spotify answered ${res.status} for ${path.split("?")[0]}`);
  }
  return res.json();
}

function toTrack(item: any, isNowPlaying: boolean, playedAt: number | null, progressMs?: number): Track {
  return {
    songName: item.name,
    artistName: (item.artists ?? []).map((a: any) => a.name).join(", "),
    albumName: item.album?.name ?? "",
    albumArtUrl: item.album?.images?.[0]?.url ?? "", // the largest cover (640px)
    trackUrl: item.external_urls?.spotify ?? "",
    isNowPlaying,
    playedAt,
    durationMs: isNowPlaying && item.duration_ms ? item.duration_ms : null,
    startedAt: isNowPlaying && typeof progressMs === "number" ? Date.now() - progressMs : null,
  };
}

export async function GET() {
  try {
    let track: Track | null = null;

    // 1. a song playing (or paused) right now; ads and podcasts are skipped
    const now = await spotify("/me/player/currently-playing?additional_types=track");
    if (now?.item && now.currently_playing_type === "track") {
      track = toTrack(now.item, !!now.is_playing, now.is_playing ? null : now.timestamp || null, now.progress_ms);
    }

    // 2. otherwise the last song played (Spotify counts a song after about 30 seconds)
    if (!track) {
      const recent = await spotify("/me/player/recently-played?limit=1");
      const last = recent?.items?.[0];
      if (last?.track) track = toTrack(last.track, false, Date.parse(last.played_at) || null);
    }

    // the logo links to the Spotify profile (looked up once per warm function)
    if (!profileUrl) {
      const me = await spotify("/me").catch(() => null);
      profileUrl = me?.external_urls?.spotify || "";
    }

    return NextResponse.json(
      { profileUrl: profileUrl || "https://open.spotify.com", track },
      // Vercel's edge keeps the answer for 5 s, so Spotify is asked at most ~12 times a minute
      // however many people are on the page, and a new song still shows up within seconds
      { headers: { "Cache-Control": "public, s-maxage=5, stale-while-revalidate=15" } }
    );
  } catch (error) {
    console.error("Spotify:", error);
    const message = error instanceof SpotifyError ? error.message : "Could not reach Spotify";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
