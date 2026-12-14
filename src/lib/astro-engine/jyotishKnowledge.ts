import fs from "fs";
import path from "path";

export interface JyotishQA {
  question: string;
  answer: string;
  source?: string;
}

const STOPWORDS = new Set([
  "what", "is", "in", "the", "a", "an", "of", "for", "to", "and", "or",
  "how", "why", "when", "where", "which", "who", "are", "does", "do",
  "can", "my", "me", "i", "you", "your", "vedic", "astrology", "jyotish",
  "kya", "hai", "hain", "kaise", "aur", "ki", "ka", "ke", "ko", "se", "mein",
]);

let cachedKB: JyotishQA[] | null = null;

function loadKB(): JyotishQA[] {
  if (cachedKB) return cachedKB;
  try {
    const filePath = path.resolve(process.cwd(), "src/data/jyotishKnowledgeBase.jsonl");
    if (!fs.existsSync(filePath)) {
      cachedKB = [];
      return cachedKB;
    }
    const raw = fs.readFileSync(filePath, "utf8");
    cachedKB = raw
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => JSON.parse(line) as JyotishQA);
  } catch {
    cachedKB = [];
  }
  return cachedKB;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
}

/**
 * Search the 602-entry OurNakshatra Jyotish Q&A knowledge base.
 * Returns top matching entries for RAG context injection.
 */
export function searchJyotishKnowledge(query: string, limit = 3): JyotishQA[] {
  const kb = loadKB();
  if (!kb.length || !query.trim()) return [];

  const tokens = tokenize(query);
  if (!tokens.length) return [];

  const scored: { item: JyotishQA; score: number }[] = [];

  for (const item of kb) {
    const qLower = item.question.toLowerCase();
    const aLower = item.answer.toLowerCase();
    let score = 0;

    for (const tok of tokens) {
      if (qLower.includes(tok)) score += 3;
      else if (aLower.includes(tok)) score += 1;
    }

    if (score > 0) {
      scored.push({ item, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.item);
}
