"use client";

import { FormEvent, KeyboardEvent, ReactNode, useCallback, useEffect, useRef, useState } from "react";
import cn from "classnames";
import SendmessageIcon from "../lottie-ui/send-message";
import { loadPiixpal } from "@/lib/piixpal";

/**
 * "Pixel", the portfolio's chatbot: a tiny pixel robot (a piixpal sprite) that answers questions
 * about Fardin. Answers stream from /api/chat, which looks things up in src/data/about-me.md.
 *
 * Look: the site's square 2px-bordered cards, serif headings, the pixel font for small status text,
 * a hard pixel shadow and stepped (pixel-style) animations. Styles live in globals.scss (.chat-*).
 */

type Role = "user" | "assistant";
type Message = { id: number; role: Role; content: string; error?: boolean };
type Status = "online" | "listening" | "thinking" | "typing";

const MAX_INPUT = 500;
const HISTORY = 6;

const SUGGESTIONS = ["What does Fardin build?", "What's his tech stack?", "Tell me about Journey Genie", "How can I reach him?"];

const STATUS_TEXT: Record<Status, string> = {
  online: "online",
  listening: "listening",
  thinking: "thinking",
  typing: "typing",
};

let nextId = 1;

/* ---------------- small pieces ---------------- */

function Robo({ size, className, spriteRef }: { size: number; className?: string; spriteRef?: (el: HTMLElement | null) => void }) {
  return <piix-sprite ref={spriteRef} name="robo" size={size} render="pixel" className={className} />;
}

/** Three pixel squares hopping in turn. */
function PixelDots() {
  return (
    <span className="chat-dots" aria-hidden>
      <i />
      <i />
      <i />
    </span>
  );
}

/** Links ([label](url) and bare URLs), **bold**, line breaks and "- " bullets. */
function inline(text: string, keyBase: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s)]+)|\*\*([^*]+)\*\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const key = `${keyBase}-${i++}`;
    if (m[2] || m[3]) {
      const href = m[2] || m[3];
      out.push(
        <a key={key} href={href} target="_blank" rel="noopener noreferrer" className="chat-link">
          {m[1] || href.replace(/^https?:\/\/(www\.)?/, "")}
        </a>
      );
    } else {
      out.push(
        <strong key={key} className="font-semibold text-[var(--text)]">
          {m[4]}
        </strong>
      );
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function RichText({ text }: { text: string }) {
  const lines = text.split("\n");
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  const flush = (k: number) => {
    if (!list.length) return;
    blocks.push(
      <ul key={`ul-${k}`} className="my-1 space-y-1">
        {list.map((item, j) => (
          <li key={j} className="flex gap-2">
            <span aria-hidden className="mt-[0.55em] h-[5px] w-[5px] shrink-0 bg-[var(--muted)]" />
            <span>{inline(item, `li-${k}-${j}`)}</span>
          </li>
        ))}
      </ul>
    );
    list = [];
  };
  lines.forEach((line, k) => {
    const bullet = /^\s*(?:[-•*]|\d+\.)\s+(.*)$/.exec(line);
    if (bullet) {
      list.push(bullet[1]);
      return;
    }
    flush(k);
    if (line.trim()) blocks.push(<p key={`p-${k}`}>{inline(line, `p-${k}`)}</p>);
  });
  flush(lines.length);
  return <div className="space-y-2">{blocks}</div>;
}

/* ---------------- the chat ---------------- */

const AiChatbot = () => {
  const [ready, setReady] = useState(false); // the robot sprite has loaded
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState<"thinking" | "typing" | null>(null);
  const [nudge, setNudge] = useState(false);
  const [sendHover, setSendHover] = useState(false);

  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const headerRobo = useRef<HTMLElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadPiixpal("robo")
      .then(() => !cancelled && setReady(true))
      .catch(() => !cancelled && setReady(true)); // the chat still works without the robot
    return () => {
      cancelled = true;
      abortRef.current?.abort();
    };
  }, []);

  // a one-time "psst" from the robot, a few seconds into the first visit of the session
  useEffect(() => {
    if (sessionStorage.getItem("pixel-nudged")) return;
    const show = setTimeout(() => {
      setNudge(true);
      sessionStorage.setItem("pixel-nudged", "1");
    }, 9000);
    const hide = setTimeout(() => setNudge(false), 15000);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, []);

  const close = useCallback(() => {
    if (!open || closing) return;
    setClosing(true);
    setTimeout(() => {
      setOpen(false);
      setClosing(false);
      launcherRef.current?.focus();
    }, 220);
  }, [open, closing]);

  const toggle = () => {
    setNudge(false);
    if (open) close();
    else setOpen(true);
  };

  // focus the field when opening; Escape closes
  useEffect(() => {
    if (!open || closing) return;
    const t = setTimeout(() => inputRef.current?.focus(), 120);
    const onKey = (e: globalThis.KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, closing, close]);

  // keep the newest message in view
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, busy, open]);

  const send = async (text: string) => {
    const content = text.trim().slice(0, MAX_INPUT);
    if (!content || busy) return;
    setInput("");
    (headerRobo.current as any)?.poke?.(); // a little hop: "got it"

    const user: Message = { id: nextId++, role: "user", content };
    const reply: Message = { id: nextId++, role: "assistant", content: "" };
    const history = [...messages.filter((m) => !m.error && m.content), user]
      .slice(-HISTORY)
      .map(({ role, content: c }) => ({ role, content: c }));
    setMessages((prev) => [...prev, user, reply]);
    setBusy("thinking");

    const update = (patch: Partial<Message>) =>
      setMessages((prev) => prev.map((m) => (m.id === reply.id ? { ...m, ...patch } : m)));

    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body || (res.headers.get("content-type") || "").includes("json")) {
        const data = await res.json().catch(() => null);
        update({ content: data?.error || "Pixel got its wires crossed. Try again?", error: true });
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let full = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        full += decoder.decode(value, { stream: true });
        if (full) {
          setBusy("typing");
          update({ content: full });
        }
      }
      if (!full.trim()) update({ content: "Hmm, I drew a blank. Could you ask that another way?", error: true });
    } catch (error) {
      if ((error as Error)?.name !== "AbortError") {
        update({ content: "Pixel couldn't connect. Check your connection and try again.", error: true });
      }
    } finally {
      setBusy(null);
      abortRef.current = null;
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    send(input);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send(input);
    }
  };

  const status: Status = busy ?? (input.trim() ? "listening" : "online");
  const canSend = !!input.trim() && !busy;
  const showPanel = open || closing;

  return (
    <>
      {/* ---------- launcher ---------- */}
      <div className="fixed bottom-4 right-4 z-[60] flex items-end gap-2 sm:bottom-6 sm:right-6">
        {nudge && !open && (
          <button type="button" onClick={toggle} className="chat-nudge">
            Psst! Ask me about Fardin
          </button>
        )}
        <button
          ref={launcherRef}
          type="button"
          onClick={toggle}
          aria-label={open ? "Close chat with Pixel" : "Chat with Pixel, Fardin's assistant"}
          aria-expanded={open}
          aria-controls="pixel-chat"
          className="chat-launcher group"
        >
          {ready ? <Robo size={34} /> : <span className="font-pixel text-[11px] text-[var(--text)]">AI</span>}
          <span className="chat-launcher-label" aria-hidden>
            {open ? "Close" : "Ask Pixel"}
          </span>
        </button>
      </div>

      {/* ---------- panel ---------- */}
      {showPanel && (
        <section
          id="pixel-chat"
          role="dialog"
          aria-label="Chat with Pixel, Fardin's assistant"
          data-state={closing ? "closing" : "open"}
          className="chat-panel"
        >
          {/* header */}
          <header className="flex items-center gap-3 border-b-2 border-[var(--border)] px-4 py-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center border-2 border-[var(--border)] bg-[var(--panel)]">
              {ready && (
                <Robo
                  size={30}
                  spriteRef={(el) => {
                    headerRobo.current = el;
                  }}
                />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-serif text-[22px] leading-none text-[var(--text)]">Pixel</p>
              <p className="mt-1.5 flex items-center gap-1.5 font-pixel text-[9px] uppercase tracking-[0.14em] text-[var(--muted)]" aria-live="polite">
                <span className={cn("chat-status-dot", `is-${status}`)} aria-hidden />
                {STATUS_TEXT[status]}
                {status !== "online" && <span className="chat-ellipsis" aria-hidden />}
              </p>
            </div>
            <button type="button" onClick={close} aria-label="Close chat" className="chat-icon-btn">
              <span aria-hidden className="absolute h-[2px] w-[16px] rotate-45 rounded-full bg-[var(--text)]" />
              <span aria-hidden className="absolute h-[2px] w-[16px] -rotate-45 rounded-full bg-[var(--text)]" />
            </button>
          </header>

          {/* messages */}
          <div ref={listRef} className="chat-scroll flex-1 overflow-y-auto px-4 py-5" aria-live="polite">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col justify-end">
                <div className="chat-msg-in">
                  {ready && <Robo size={60} className="mb-3" />}
                  <p className="font-serif text-[28px] leading-none text-[var(--text)]">Hi, I&apos;m Pixel.</p>
                  <p className="mt-2 text-[14px] leading-relaxed text-[var(--muted)]">
                    Fardin&apos;s little assistant. Ask me about his projects, skills, studies, or how to reach him.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {SUGGESTIONS.map((q) => (
                      <button key={q} type="button" onClick={() => send(q)} className="chat-chip">
                        {q}
                      </button>
                    ))}
                  </div>
                  <p className="mt-4 font-pixel text-[8px] uppercase tracking-[0.14em] text-[var(--muted)] opacity-80">
                    Answers come from Fardin&apos;s notes · can be wrong
                  </p>
                </div>
              </div>
            ) : (
              <ul className="space-y-4">
                {messages.map((m, i) => {
                  const last = i === messages.length - 1;
                  if (m.role === "user") {
                    return (
                      <li key={m.id} className="chat-msg-in flex justify-end">
                        <p className="max-w-[85%] whitespace-pre-wrap break-words bg-[var(--text)] px-3.5 py-2 text-[14px] leading-relaxed text-[var(--bg)]">
                          {m.content}
                        </p>
                      </li>
                    );
                  }
                  return (
                    <li key={m.id} className="chat-msg-in">
                      <div
                        className={cn(
                          "max-w-[92%] break-words border-l-2 pl-3 text-[14px] leading-relaxed",
                          m.error ? "border-[var(--border)] text-[var(--muted)]" : "border-[var(--border-strong)] text-[var(--text-soft,var(--text))]"
                        )}
                      >
                        {!m.content && last && busy === "thinking" ? (
                          <span className="flex items-center gap-2.5 py-1 text-[var(--muted)]">
                            <PixelDots />
                            <span className="font-pixel text-[9px] uppercase tracking-[0.14em]">thinking</span>
                          </span>
                        ) : (
                          <>
                            <RichText text={m.content} />
                            {last && busy === "typing" && <span className="chat-caret" aria-hidden />}
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* input */}
          <form onSubmit={onSubmit} className="chat-inputbar">
            <label htmlFor="pixel-input" className="sr-only">
              Ask Pixel about Fardin
            </label>
            <input
              id="pixel-input"
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value.slice(0, MAX_INPUT))}
              onKeyDown={onKeyDown}
              placeholder={busy ? "Pixel is answering…" : "Ask about Fardin…"}
              autoComplete="off"
              className="min-w-0 flex-1 bg-transparent px-1 text-[14px] text-[var(--text)] outline-none placeholder:text-[var(--muted)]"
            />
            <button
              type="submit"
              disabled={!canSend}
              aria-label="Send"
              onMouseEnter={() => setSendHover(true)}
              onMouseLeave={() => setSendHover(false)}
              className="chat-send"
            >
              <SendmessageIcon lottieName="PixelChatSend" bare invert active={sendHover && canSend} iconClassName="h-6 w-6" />
            </button>
          </form>
        </section>
      )}
    </>
  );
};

export default AiChatbot;
