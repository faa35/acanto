# Acanto: my portfolio

**Live:** [acanto7.vercel.app](https://acanto7.vercel.app)

My personal site: who I am, what I've built, and a few small toys.

## What's on it

- **Home:** intro, resume, live Discord status, 3D map of SFU, what I'm listening to, GitHub / LinkedIn / Instagram, the tools I use, a hanging spider, and a clock made of tiny people.
- **Projects:** my 8 coding projects and my GitHub contribution graph.
- **Beyond the Code:** non-coding work (an ArcGIS StoryMap).
- **Pixel:** an AI chatbot that answers questions about me.
- **Pixel critters** on every page (bees by day, fireflies by night), a light/dark theme, and it works on phone, tablet and desktop.

## How it got here

```mermaid
flowchart TD
    A["💡 Idea<br/>A portfolio that shows what I'm doing live:<br/>Discord, music, a map, an AI chat"] --> B["v1 website on Vercel<br/>Next.js + React"]
    B --> C{"These need secret API keys.<br/>I thought Vercel could only host<br/>the website, not a backend."}
    C --> D["Built my own Spring Boot backend<br/>on Render: acanto7.onrender.com"]
    D --> E["Render's free plan falls asleep<br/>→ renderRunning.py pinged it every 40 s"]
    E --> F["Journey Genie v2 was already on Render<br/>(and I was paying for it)<br/>→ added a hidden /api/details page there"]
    F --> G["Problems:<br/>keys visible to anyone, slow wake-ups,<br/>local testing blocked (CORS)"]
    G --> H["Found out Vercel runs backend code too<br/>(Next.js API routes)"]
    H --> I["v2: everything on Vercel<br/>keys in environment variables, no Render"]
    I --> J["Redesign, new pages, pixel critters,<br/>Pixel chatbot, GitHub graph"]
```

### 1. The idea (Fall 2024)

I wanted more than a list of links. The site shows what I'm doing right now: my Discord status, the song I'm playing, a 3D map of my school, and an AI that can answer questions about me.

### 2. v1: the first website

- Built with Next.js, React, TypeScript and Tailwind CSS, hosted on Vercel.
- **Music:** tried Spotify first, but its login tokens expire every hour, so I switched to Last.fm.
- **Chatbot:** started with Google Gemini, then moved to OpenAI.

### 3. The backend problem

Discord, Last.fm, Maps and the AI all need secret API keys. I thought Vercel could only host the website itself, so the keys had to live somewhere else.

- **Dec 2024:** I built a small **Spring Boot backend on Render** (the Java code in this repo). The site asked `acanto7.onrender.com/api/details` for its keys.
- Render's free plan falls asleep after a while, so `renderRunning.py` pinged it every 40 seconds to keep it awake.
- **Jan 2025:** my **Journey Genie v2** app was already running on Render, and I was paying for it. So I added a **hidden `/api/details` page** there and pointed the portfolio at it: one server, no extra cost.

### 4. Why that wasn't great

- Anyone could open that page and see my keys.
- When the server was asleep, cards loaded late or not at all.
- It blocked `localhost` (CORS), so testing on my laptop broke.

### 5. v2: everything on Vercel (Nov 2026)

Turns out Vercel runs backend code too, as **Next.js API routes**. So I:

- moved every API call into `frontend/src/app/api/` (`/api/lastfm`, `/api/chat`, `/api/github`);
- put the keys in Vercel environment variables, so they never reach the browser;
- stopped using Render and the Java backend.

Then I redesigned the whole site:

- **Look:** warm paper / charcoal colours, serif fonts, square cards and a fixed sidebar.
- **Every screen:** every card shows on phone, tablet and desktop, with a menu on phones.
- **Fonts:** self-hosted, because downloading them from Google Fonts kept failing.
- **3D map:** moved from Google's "alpha" version to "beta" to get rid of the "alpha channel" banner.
- **Projects:** a tile grid plus my GitHub contribution graph, and a new **Beyond the Code** page.
- **Pixel critters** ([piixpal](https://github.com/diiviikk5/Piixpal)): a spider, Lurk, bees and fireflies, Pip the bird, Moss the mushroom, a bug on GitHub, and a crowd that spells the time.
- **Pixel, the new chatbot:**
  - It searches my notes file (`about-me.md`) on the server for free, then sends only the best parts to OpenAI.
  - Answers are short, stream in word by word, repeated questions are cached, and there's a rate limit, so it stays cheap.

## How it works now

```mermaid
flowchart LR
    V["Visitor"] --> P["Website on Vercel<br/>(Next.js pages)"]
    P --> R["API routes on Vercel<br/>🔒 keys stay here"]
    R --> L["Last.fm<br/>(now playing)"]
    R --> O["OpenAI<br/>(Pixel chatbot)"]
    R --> G["GitHub<br/>(contribution graph)"]
    P --> D["Lanyard<br/>(Discord status)"]
    P --> M["Google Maps 3D"]
```

## Why are there two parts in this repo?

| Part | What it is | Used now? |
| --- | --- | --- |
| `frontend/` | the website (pages, API routes, cards, chatbot) | ✅ yes, deployed on Vercel |
| `src/`, `pom.xml`, `Dockerfile`, `mvnw`, `renderRunning.py` | the old Spring Boot backend from v1 (Render) | ❌ no, kept for history |

Both parts are on GitHub. The old backend's `/api/details` now only returns public info (no keys).

## Where things come from

| Thing | From |
| --- | --- |
| Discord status | [Lanyard](https://github.com/Phineas/lanyard) + profile badges from [dcdn.dstn.to](https://dcdn.dstn.to) |
| Now playing | [Last.fm API](https://www.last.fm/api) |
| 3D map | [Google Maps JavaScript API](https://developers.google.com/maps/documentation/javascript) (3D maps) |
| AI chatbot | [OpenAI API](https://platform.openai.com) |
| GitHub graph | my public [GitHub](https://github.com/faa35) contribution calendar |
| Pixel critters, crowd, robot | [piixpal](https://github.com/diiviikk5/Piixpal) (MIT) |
| Animated icons | [Lottie](https://github.com/airbnb/lottie-web) animations from [LottieFiles](https://lottiefiles.com) |
| Fade-in effect | [Magic UI](https://magicui.design) + [Framer Motion](https://www.framer.com/motion/) |
| Light/dark theme | [next-themes](https://github.com/pacocoursey/next-themes) |
| Icons | [react-icons](https://react-icons.github.io/react-icons/) |
| Fonts | Newsreader, Instrument Serif, JetBrains Mono, Silkscreen from [Google Fonts](https://fonts.google.com) (self-hosted); Silka from [Atipo Foundry](https://www.atipofoundry.com) |
| StoryMap | [ArcGIS StoryMaps](https://storymaps.arcgis.com/stories/0b571550b7c54ea5a4ad96a2e879acf9) |
| Favicon | [Flaticon](https://www.flaticon.com) icon, made with [RealFaviconGenerator](https://realfavicongenerator.net) |

## Run it locally

```bash
cd frontend
npm install
cp .env.example .env.local   # then fill in the keys
npm run dev                  # http://localhost:3000
```

| Variable | For |
| --- | --- |
| `LASTFM_API_KEY`, `LASTFM_USERNAME` | now playing |
| `OPENAI_API_KEY` (optional `OPENAI_MODEL`, default `gpt-4o-mini`) | chatbot |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | 3D map (restrict it to your domain in Google Cloud) |
| `NEXT_PUBLIC_DISCORD_USER_ID`, `GITHUB_USERNAME` | optional, default to mine |

On Vercel, add the same variables in **Project → Settings → Environment Variables**.

## Update my info

- What the chatbot knows: `frontend/src/data/about-me.md`
- Projects and Beyond the Code: `frontend/src/data/projects.ts`
