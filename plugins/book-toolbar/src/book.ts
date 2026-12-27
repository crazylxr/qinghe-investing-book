import manifest from "../../../book.manifest.json"

export const chapters = manifest.entries
  .filter((entry) => entry.status === "published" && entry.id !== "home")
  .map(({ id, url, label, part }) => {
    const [name, ...rest] = label.split(/[：:]/)
    const title = rest.join("：") || label
    return {
      id,
      url,
      name: name.replace(/^附录/, "附录 "),
      title,
      label,
      part: part === "前置" ? "开始阅读" : part === "收束" ? "回顾" : part.replace("：", " · "),
    }
  })
export type Chapter = (typeof chapters)[number]
export const findChapter = (slug: string | null) => chapters.find((c) => c.id === slug)
export const bookTitle = manifest.title
export const decisions = ["愿意买", "不买", "信息还不够"] as const
export const stages = ["home", "chapter-02", "chapter-09", "chapter-11"]
export const stageTitle = (slug: string) => findChapter(slug)?.name ?? "读书前"

export type Spot = {
  chapter: string
  section: string
  anchor: string
  quote: string
  progress: number
}
export type Decision = {
  stage: string
  choice: string
  reason: string
  date: string
}
export function spotUrl(spot: Spot) {
  return (
    (findChapter(spot.chapter)?.url ?? "/") +
    (spot.anchor ? "#" + encodeURIComponent(spot.anchor) : "")
  )
}
export function validSpot(value: unknown): value is Spot {
  const s = value as Spot
  return (
    !!s &&
    !!findChapter(s.chapter) &&
    typeof s.section === "string" &&
    typeof s.anchor === "string" &&
    typeof s.quote === "string" &&
    Number.isFinite(s.progress) &&
    s.progress >= 0 &&
    s.progress <= 100
  )
}
export function validDecision(v: Decision) {
  return (
    v &&
    stages.includes(v.stage) &&
    decisions.some((d) => d === v.choice) &&
    typeof v.reason === "string" &&
    typeof v.date === "string"
  )
}
export function brief(s: string, max = 27) {
  return s.length <= max ? s : s.slice(0, max).trimEnd() + "…"
}

export function practiceOrigin(from: string | null) {
  const chapter = findChapter(from)
  if (!chapter) return null
  return { chapter, next: chapters[chapters.indexOf(chapter) + 1] ?? null }
}

export type Mode = "two" | "three" | "focus"
export function effectiveMode(mode: Mode, width: number) {
  if (width < 901) return "single"
  return mode === "three" && width < 1260 ? "two" : mode
}

export function journalText(log: Decision[], marks: Spot[]) {
  const lines = [
    "青禾茶铺 · 我的阅读手记",
    "《" + bookTitle + "》",
    "",
    "一年赚 15 万，开价 80 万，你接吗？",
    "",
  ]
  log.forEach((d) =>
    lines.push(d.date + " · " + stageTitle(d.stage) + "　" + d.choice, d.reason, ""),
  )
  if (marks.length) lines.push("我的书签", "")
  for (const s of marks)
    lines.push(
      findChapter(s.chapter)!.name + " · " + s.section,
      s.quote,
      "https://qinghe.taoweng.site" + spotUrl(s),
      "",
    )
  return lines.join("\n")
}
