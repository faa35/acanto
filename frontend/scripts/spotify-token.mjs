// One-time Spotify sign-in for the music card: `npm run spotify:token` (from the frontend folder).
//
// Before running it:
//   1. developer.spotify.com/dashboard → your app → Settings:
//        - add the redirect URI  http://127.0.0.1:8888/callback
//        - User Management: add your own Spotify account (name + email)
//   2. put the app's Client ID and Client Secret in frontend/.env.local:
//        SPOTIFY_CLIENT_ID=...
//        SPOTIFY_CLIENT_SECRET=...
//
// It opens Spotify's sign-in page, catches the answer on this computer, and saves a long-lived
// SPOTIFY_REFRESH_TOKEN into .env.local (it never prints it). Copy all three values to Vercel after.

import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { exec } from "node:child_process";
import { resolve } from "node:path";

const ENV_FILE = resolve(process.cwd(), ".env.local");
const PORT = 8888;
const REDIRECT_URI = `http://127.0.0.1:${PORT}/callback`;
const SCOPES = "user-read-currently-playing user-read-recently-played";

const envText = existsSync(ENV_FILE) ? readFileSync(ENV_FILE, "utf8") : "";
const env = Object.fromEntries(
  envText
    .split(/\r?\n/)
    .map((line) => /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line))
    .filter(Boolean)
    .map(([, key, value]) => [key, value.replace(/^["']|["']$/g, "")])
);
const clientId = env.SPOTIFY_CLIENT_ID;
const clientSecret = env.SPOTIFY_CLIENT_SECRET;
if (!clientId || !clientSecret) {
  console.error(`Add SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET to ${ENV_FILE} first (from your app in developer.spotify.com/dashboard).`);
  process.exit(1);
}

const state = randomBytes(12).toString("hex");
const authUrl =
  "https://accounts.spotify.com/authorize?" +
  new URLSearchParams({ response_type: "code", client_id: clientId, scope: SCOPES, redirect_uri: REDIRECT_URI, state });

/** Put KEY=value in .env.local, replacing the line if it's already there. */
function saveEnv(key, value) {
  const current = existsSync(ENV_FILE) ? readFileSync(ENV_FILE, "utf8") : "";
  const line = `${key}=${value}`;
  const pattern = new RegExp(`^${key}=.*$`, "m");
  const next = pattern.test(current) ? current.replace(pattern, line) : `${current.replace(/\s*$/, "")}\n${line}\n`;
  writeFileSync(ENV_FILE, next);
}

const page = (title, text) =>
  `<!doctype html><meta charset="utf-8"><title>${title}</title>` +
  `<body style="font:16px/1.5 system-ui;background:#141210;color:#eee0c9;display:grid;place-items:center;height:100vh;margin:0">` +
  `<div style="max-width:420px;text-align:center"><h1 style="font-weight:500">${title}</h1><p>${text}</p></div>`;

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", REDIRECT_URI);
  if (url.pathname !== "/callback") {
    res.writeHead(404).end();
    return;
  }
  const finish = (status, title, text, exitCode) => {
    res.writeHead(status, { "Content-Type": "text/html; charset=utf-8" }).end(page(title, text));
    server.close();
    setTimeout(() => process.exit(exitCode), 100);
  };

  if (url.searchParams.get("state") !== state) return finish(400, "Something's off", "The sign-in didn't match. Run the command again.", 1);
  if (url.searchParams.get("error")) {
    console.error(`Spotify said: ${url.searchParams.get("error")}`);
    return finish(400, "Not connected", "Spotify sign-in was cancelled. Run the command again.", 1);
  }

  try {
    const tokenRes = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ grant_type: "authorization_code", code: url.searchParams.get("code") ?? "", redirect_uri: REDIRECT_URI }),
    });
    const data = await tokenRes.json();
    if (!tokenRes.ok || !data.refresh_token) throw new Error(data.error_description || data.error || `HTTP ${tokenRes.status}`);

    saveEnv("SPOTIFY_REFRESH_TOKEN", data.refresh_token);

    // quick check that the music endpoints answer (403 = account not in User Management, or no Premium)
    const check = await fetch("https://api.spotify.com/v1/me/player/recently-played?limit=1", {
      headers: { Authorization: `Bearer ${data.access_token}` },
    });
    console.log(`\nSaved SPOTIFY_REFRESH_TOKEN to ${ENV_FILE}`);
    console.log(check.ok ? "Spotify answered fine." : `Heads up: Spotify answered ${check.status} when reading your recent songs.`);
    console.log("Next: restart `npm run dev`, then add SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET and SPOTIFY_REFRESH_TOKEN");
    console.log("in Vercel → Project → Settings → Environment Variables, and redeploy.\n");
    finish(200, "Connected", "Your Spotify is linked to the music card. You can close this tab.", 0);
  } catch (error) {
    console.error("Could not finish the sign-in:", error.message);
    finish(500, "Not connected", "Something went wrong. Check the terminal, then run the command again.", 1);
  }
});

server.on("error", (error) => {
  console.error(error.code === "EADDRINUSE" ? `Port ${PORT} is busy. Close whatever uses it and run this again.` : error.message);
  process.exit(1);
});

server.listen(PORT, "127.0.0.1", () => {
  console.log("Opening Spotify's sign-in page. If it doesn't open, paste this into your browser:\n");
  console.log(authUrl + "\n");
  const opener = process.platform === "win32" ? `start "" "${authUrl}"` : process.platform === "darwin" ? `open "${authUrl}"` : `xdg-open "${authUrl}"`;
  exec(opener, () => {});
});
