import { findChapter } from "./book"

export type Passage = { chapter: string; heading: string; anchor: string; text: string }
export type Hit = Passage & { score: number; excerpt: string }
// Keep decimal points so 9.1 万 does not become a match for 91 万.
const clean = (s: string) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}%.]/gu, "")
export function excerpt(text: string, term: string, limit = 64) {
  const hit = text.toLowerCase().indexOf(term.toLowerCase())
  const start = Math.max(0, hit - 15)
  return (
    (start ? "…" : "") + text.slice(start, start + limit) + (start + limit < text.length ? "…" : "")
  )
}

export function search(passages: Passage[], query: string): Hit[] {
  const term = query.trim()
  const q = clean(term)
  if (!/[\p{L}\p{N}]/u.test(q)) return []
  const parts = term.split(/\s+/).map(clean).filter(Boolean)
  const best = new Map<string, Hit>()
  for (const p of passages) {
    const page = findChapter(p.chapter)
    if (!page) continue
    const title = clean(p.heading)
    const body = clean(p.text)
    // Match a whole heading before matching fragments in paragraph text.
    let score =
      title === q
        ? 110
        : title.startsWith(q)
          ? 105
          : title.includes(q)
            ? 98
            : parts.length > 1 && parts.every((w) => title.includes(w))
              ? 89
              : body.includes(q)
                ? 75
                : parts.length > 1 && parts.every((w) => title.includes(w) || body.includes(w))
                  ? 55
                  : 0
    if (!score && q.length > 2 && !/\d/.test(q)) {
      const words = Array.from({ length: q.length - 1 }, (_, i) => q.slice(i, i + 2))
      const coverage =
        words.filter((w) => title.includes(w) || body.includes(w)).length / words.length
      if (coverage >= 0.65) score = Math.round(40 * coverage)
    }
    if (!score) continue
    const key = p.chapter + "#" + p.heading
    if ((best.get(key)?.score ?? 0) >= score) continue
    best.set(key, { ...p, score, excerpt: excerpt(p.text, term) })
  }
  return [...best.values()].sort((a, b) => b.score - a.score).slice(0, 20)
}
