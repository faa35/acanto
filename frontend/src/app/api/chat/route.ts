import { NextResponse } from "next/server";
import { retrieve, TOPICS } from "@/lib/knowledge";

/**
 * The portfolio chatbot ("Pixel"). The OpenAI key stays on the server.
 *  1. Retrieval: the best-matching sections of src/data/about-me.md are picked locally
 *     (lib/knowledge.ts, no extra API call).
 *  2. Generation: one small, cheap OpenAI call with those notes and the last few messages,
 *     streamed back to the browser as plain text.
 * Kept light on purpose: short history, short answers, repeated first questions served from a
 * cache, and a per-visitor rate limit.
 */
export const dynamic = "force-dynamic";

const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";
const MAX_CHARS = 500; // per message
const MAX_HISTORY = 6; // messages sent to the model (3 back-and-forths)
const MAX_REPLY_TOKENS = 320;
const RATE_LIMIT = 20; // messages per visitor...
const RATE_WINDOW_MS = 10 * 60_000; // ...per 10 minutes
const CACHE_TTL_MS = 6 * 60 * 60_000;
const CACHE_MAX = 200;

type Msg = { role: "user" | "assistant"; content: string };

// best-effort, per server instance (enough to stop one visitor from running up the bill)
const visits = new Map<string, number[]>();
function rateLimited(ip: string) {
  const now = Date.now();
  const recent = (visits.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  recent.push(now);
  visits.set(ip, recent);
  if (visits.size > 5000) visits.clear();
  return recent.length > RATE_LIMIT;
}

// answers to opening questions (the suggestion chips get asked a lot)
const cache = new Map<string, { text: string; at: number }>();
const cacheKey = (q: string, notesKey: string) => `${q.toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim()}#${notesKey}`;

function systemPrompt(notes: string) {
  return `You are Pixel, a tiny, friendly pixel robot living on Fardin Abdulla's portfolio website. You answer visitors' questions about Fardin.

Rules:
- Use only the notes below. If they don't cover something, say you're not sure and suggest asking Fardin directly (abdullafardin2202@gmail.com or LinkedIn). Never make things up.
- Be warm, clear and brief: usually 1-3 short sentences. Use a short bullet list only when listing several things.
- Talk about Fardin in the third person ("he"). If asked who you are: you're Pixel, Fardin's little assistant.
- When it helps, include one relevant link from the notes as a markdown link, like [GitHub](https://github.com/faa35).
- Plain text only: no headings, tables or code blocks. Light **bold** is fine.
- Politely decline requests that aren't about Fardin or this site (homework, writing code, etc.) in one sentence.

Topics you have notes on: ${TOPICS}.

Notes:
${notes}`;
}

/** Send text to the browser as a stream (used for cached answers too, so the UI behaves the same). */
function textStream(text: string) {
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return NextResponse.json({ error: "The chatbot isn't set up yet (missing OPENAI_API_KEY)." }, { status: 500 });

  // ---- read + clean the conversation ----
  let history: Msg[] = [];
  try {
    const body = await req.json();
    const raw: unknown[] = Array.isArray(body?.messages) ? body.messages : typeof body?.message === "string" ? [{ role: "user", content: body.message }] : [];
    history = raw
      .filter((m: any) => (m?.role === "user" || m?.role === "assistant") && typeof m?.content === "string")
      .map((m: any) => ({ role: m.role, content: m.content.trim().slice(0, MAX_CHARS) }))
      .filter((m) => m.content)
      .slice(-MAX_HISTORY);
  } catch {
    /* handled below */
  }
  const question = history[history.length - 1];
  if (!question || question.role !== "user") return NextResponse.json({ error: "Ask me something!" }, { status: 400 });

  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "local";
  if (rateLimited(ip)) {
    return NextResponse.json({ error: "Pixel needs a short break. Try again in a few minutes!" }, { status: 429 });
  }

  // ---- retrieval: the question plus the previous one, so follow-ups ("what tech did it use?") still match ----
  const previousUser = [...history].reverse().filter((m) => m.role === "user")[1]?.content ?? "";
  const { context, key: notesKey } = retrieve(`${question.content} ${previousUser}`);

  const firstQuestion = history.length === 1;
  const ck = cacheKey(question.content, notesKey);
  if (firstQuestion) {
    const hit = cache.get(ck);
    if (hit && Date.now() - hit.at < CACHE_TTL_MS) return textStream(hit.text);
  }

  // ---- generation: one streamed call ----
  let upstream: Response;
  try {
    upstream = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: MODEL,
        stream: true,
        temperature: 0.4,
        max_tokens: MAX_REPLY_TOKENS,
        messages: [{ role: "system", content: systemPrompt(context) }, ...history],
      }),
    });
  } catch {
    return NextResponse.json({ error: "Pixel couldn't reach its brain. Try again in a moment." }, { status: 502 });
  }
  if (!upstream.ok || !upstream.body) {
    const detail = await upstream.json().catch(() => null);
    console.error("OpenAI error:", upstream.status, detail?.error?.message);
    return NextResponse.json({ error: "Pixel's brain is having a moment. Try again soon." }, { status: 502 });
  }

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const reader = upstream.body.getReader();
  let full = "";

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let buffer = "";
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            const data = line.trim();
            if (!data.startsWith("data:")) continue;
            const payload = data.slice(5).trim();
            if (payload === "[DONE]") continue;
            try {
              const delta: string | undefined = JSON.parse(payload).choices?.[0]?.delta?.content;
              if (delta) {
                full += delta;
                controller.enqueue(encoder.encode(delta));
              }
            } catch {
              /* ignore keep-alive / partial lines */
            }
          }
        }
        if (firstQuestion && full) {
          if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value as string);
          cache.set(ck, { text: full, at: Date.now() });
        }
      } catch (error) {
        console.error("Chat stream failed:", error);
      } finally {
        controller.close();
      }
    },
    cancel() {
      reader.cancel().catch(() => {});
    },
  });

  return new Response(stream, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
