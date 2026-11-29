import notes from "@/data/about-me.md";

/**
 * The chatbot's retrieval step (the "R" in RAG), done locally so it costs nothing:
 * src/data/about-me.md is split into sections at its "##" / "###" headings, and each question is
 * matched against them with BM25 (the classic search-engine ranking). Only the best few sections
 * are sent to the AI, so the prompt stays small however big the notes file gets.
 * The "About" section is always included.
 */

type Section = { title: string; text: string; tf: Map<string, number>; len: number };

const STOP = new Set(
  "a an and are as at be but by can could did do does for from has have he her him his how i if in into is it its just me my of on or our she so tell than that the their them then there these they this to us was we were what when where which who whom why will with would you your about any some more most much also please know give show".split(
    " "
  )
);

// a few ways people ask for the same thing, so "tech stack" finds Skills and "reach him" finds Contact
const SYNONYMS: Record<string, string[]> = {
  stack: ["skills", "technologies", "tools", "languages", "frameworks"],
  tech: ["skills", "technologies", "tools"],
  technology: ["skills", "tools"],
  language: ["skills", "languages"],
  framework: ["skills", "frameworks"],
  tool: ["skills", "tools"],
  contact: ["email", "linkedin", "reach"],
  reach: ["contact", "email", "linkedin"],
  email: ["contact"],
  hire: ["contact", "coop", "internship", "resume"],
  hiring: ["contact", "coop", "internship"],
  internship: ["coop", "contact"],
  job: ["work", "experience", "tutor"],
  work: ["experience", "tutor"],
  experience: ["work", "tutor"],
  school: ["education", "university", "sfu"],
  university: ["education", "sfu"],
  college: ["education", "university", "sfu"],
  study: ["education", "coursework", "sfu"],
  studying: ["education", "coursework", "sfu"],
  degree: ["education", "bsc"],
  graduate: ["education"],
  course: ["coursework", "cmpt"],
  class: ["coursework", "cmpt"],
  hobby: ["interests"],
  hobbie: ["interests"],
  fun: ["interests"],
  free: ["interests"],
  soccer: ["football", "interests", "ronaldo"],
  football: ["interests", "ronaldo"],
  music: ["interests", "last"],
  ai: ["artificial", "intelligence", "machine", "learning"],
  ml: ["machine", "learning"],
  website: ["portfolio"],
  site: ["portfolio"],
  portfolio: ["website"],
  cv: ["resume"],
  resume: ["cv"],
  project: ["projects"],
  build: ["project", "projects"],
  built: ["project", "projects"],
  made: ["project", "projects"],
  live: ["location", "burnaby", "vancouver"],
  location: ["burnaby", "vancouver"],
  where: ["location", "burnaby"],
  who: ["about"],
  bot: ["chatbot", "pixel"],
};

function stem(word: string) {
  if (word.length > 4 && word.endsWith("ies")) return word.slice(0, -3) + "y";
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

function tokenize(text: string) {
  return (text.toLowerCase().match(/[a-z0-9+#*]+/g) || []).map(stem).filter((w) => w.length > 1 && !STOP.has(w));
}

function parse(markdown: string): Section[] {
  const body = markdown.replace(/<!--[\s\S]*?-->/g, "");
  const sections: { title: string; lines: string[] }[] = [];
  let h2 = "";
  for (const line of body.split(/\r?\n/)) {
    const m = /^(#{2,3})\s+(.*)$/.exec(line);
    if (m) {
      if (m[1] === "##") h2 = m[2].trim();
      sections.push({ title: m[1] === "##" ? h2 : `${h2} > ${m[2].trim()}`, lines: [] });
    } else if (sections.length) {
      sections[sections.length - 1].lines.push(line);
    }
  }
  return sections
    .map(({ title, lines }) => ({ title, text: lines.join("\n").trim() }))
    .filter((s) => s.text)
    .map((s) => {
      // the heading counts twice: a question that names the section should find it
      const words = [...tokenize(s.title), ...tokenize(s.title), ...tokenize(s.text)];
      const tf = new Map<string, number>();
      for (const w of words) tf.set(w, (tf.get(w) || 0) + 1);
      return { ...s, tf, len: words.length };
    });
}

const SECTIONS = parse(notes);
const CORE = SECTIONS.find((s) => s.title.toLowerCase() === "about") ?? SECTIONS[0];
const AVG_LEN = SECTIONS.reduce((n, s) => n + s.len, 0) / Math.max(1, SECTIONS.length);
const DF = new Map<string, number>();
for (const s of SECTIONS) for (const w of Array.from(s.tf.keys())) DF.set(w, (DF.get(w) || 0) + 1);

/** The headings the bot has notes on (shown to the AI so it knows what it can talk about). */
export const TOPICS = Array.from(new Set(SECTIONS.map((s) => s.title.split(" > ").pop()))).join(", ");

const MAX_SECTIONS = 4;
const MAX_CHARS = 3600; // roughly 900 tokens of notes per question

/** The notes to send with a question: "About" plus the best-matching sections. */
export function retrieve(query: string) {
  const weights = new Map<string, number>();
  for (const w of tokenize(query)) {
    weights.set(w, Math.max(weights.get(w) || 0, 1));
    for (const syn of SYNONYMS[w] || []) {
      const s = stem(syn);
      weights.set(s, Math.max(weights.get(s) || 0, 0.6));
    }
  }

  const k1 = 1.2;
  const b = 0.75;
  const N = SECTIONS.length;
  const scored = SECTIONS.map((s) => {
    let score = 0;
    for (const [w, weight] of Array.from(weights)) {
      const f = s.tf.get(w);
      if (!f) continue;
      const df = DF.get(w) || 0;
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
      score += weight * idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * s.len) / AVG_LEN)));
    }
    return { s, score };
  })
    .filter((x) => x.score > 0 && x.s !== CORE)
    .sort((a, b2) => b2.score - a.score);

  const picked: Section[] = [CORE];
  let chars = CORE.text.length;
  for (const { s } of scored) {
    if (picked.length > MAX_SECTIONS || chars + s.text.length > MAX_CHARS) continue;
    picked.push(s);
    chars += s.text.length;
  }
  // nothing matched: give it the contact details so it can point people to Fardin
  if (picked.length === 1) {
    const contact = SECTIONS.find((s) => s.title.toLowerCase() === "contact");
    if (contact) picked.push(contact);
  }

  return {
    context: picked.map((s) => `### ${s.title}\n${s.text}`).join("\n\n"),
    key: picked.map((s) => s.title).join("|"),
  };
}
