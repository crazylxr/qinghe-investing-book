import { findChapter } from "./book"
import { conceptFor } from "./glossary"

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

// Prepare aliases once per query. Preserve boundaries in the original text:
// FCF is also the start of FCFF, and “恢复利润” contains the characters 复利.
function matcher(word: string) {
  if (/^[a-z]+$/.test(word)) {
    const token = word === "pe" ? "p/?e" : word
    const re = new RegExp("(?:^|[^a-z])" + token + "(?![a-z])", "i")
    return (raw: string) => re.test(raw.normalize("NFKC"))
  }
  if (word === "复利") return (_: string, value: string) => /(?:^|[^恢])复利/.test(value)
  return (_: string, value: string) => value.includes(word)
}

export function search(passages: Passage[], query: string): Hit[] {
  const term = query.trim()
  const concept = conceptFor(term)
  const names = concept ? [...new Set([concept.name, ...concept.aliases].map(clean))] : []
  const phrase = clean(term)
  const q = names.find((n) => phrase.includes(n)) || phrase
  const direct = matcher(q)
  const aliases = names.filter((n) => n !== q).map(matcher)
  if (!/[\p{L}\p{N}]/u.test(q)) return []
  const parts = term.split(/\s+/).map(clean).filter(Boolean)
  const words =
    !concept && q.length > 2 && !/\d/.test(q)
      ? Array.from({ length: q.length - 1 }, (_, i) => q.slice(i, i + 2))
      : []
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
    if (concept) {
      const mainTitle = direct(p.heading, title)
      const inTitle = mainTitle || aliases.some((matches) => matches(p.heading, title))
      const mainBody = direct(p.text, body)
      if (!inTitle && !mainBody && !aliases.some((matches) => matches(p.text, body))) continue
      const inLesson = p.chapter === concept.chapter
      score = (mainTitle ? 108 : inTitle ? 100 : mainBody ? 77 : 71) + (inLesson ? 40 : 0)
      if (/^\d+\.\s/.test(p.heading) || p.text.startsWith("参考答案")) score -= 50
    }
    if (!score && words.length) {
      const coverage =
        words.filter((w) => title.includes(w) || body.includes(w)).length / words.length
      if (coverage >= 0.65) score = Math.round(40 * coverage)
    }
    if (!score) continue
    const key = p.chapter + "#" + p.heading
    if ((best.get(key)?.score ?? 0) >= score) continue
    const found = concept
      ? [concept.name, ...concept.aliases].find((n) =>
          p.text.toLowerCase().includes(n.toLowerCase()),
        )
      : undefined
    best.set(key, { ...p, score, excerpt: excerpt(p.text, found || term) })
  }
  return [...best.values()].sort((a, b) => b.score - a.score).slice(0, 20)
}
