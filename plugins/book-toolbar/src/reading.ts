import {
  brief,
  type Chapter,
  type Spot,
  type Decision,
  validSpot,
  validDecision,
  type Mode,
} from "./book"
import { readingProgress } from "../dist/reading-progress.js"

const memory = new Map<string, string>()
export function read<T>(key: string, fallback: T): T {
  try {
    const value = memory.get(key) ?? localStorage.getItem(key)
    return value ? JSON.parse(value) : fallback
  } catch {
    return fallback
  }
}
export function persist(key: string, value: unknown) {
  const data = JSON.stringify(value)
  try {
    if (value == null) localStorage.removeItem(key)
    else localStorage.setItem(key, data)
    memory.delete(key)
    return true
  } catch {
    memory.set(key, data)
    return false
  }
}
export const keys = {
  resume: "qinghe-last-v1",
  marks: "qinghe-marks-v1",
  log: "qinghe-decisions-v1",
  type: "qinghe-typography-v1",
  mode: "qinghe-reading-layout",
}
export function initialMode(): Mode {
  try {
    const mode = memory.get(keys.mode) ?? localStorage.getItem(keys.mode)
    return mode === "focus" || mode === "three" ? mode : "two"
  } catch {
    return "two"
  }
}
export function saveMode(mode: Mode) {
  try {
    localStorage.setItem(keys.mode, mode)
    memory.delete(keys.mode)
    return true
  } catch {
    memory.set(keys.mode, mode)
    return false
  }
}
export function loadTypography() {
  const t = read(keys.type, { font: 0, spacing: 1 })
  const font = Number.isInteger(t?.font) && Math.abs(t.font) <= 2 ? t.font : 0
  const spacing = [0, 1, 2].includes(t?.spacing) ? t.spacing : 1
  return { font, spacing }
}
export function loadMarks() {
  const data = read<Spot[]>(keys.marks, [])
  return Array.isArray(data) ? data.filter(validSpot) : []
}
export function loadLog() {
  const data = read<Decision[]>(keys.log, [])
  return Array.isArray(data) ? data.filter(validDecision) : []
}
export function loadLast() {
  const value = read<Spot | null>(keys.resume, null)
  return validSpot(value) ? value : null
}
export const sameSpot = (a: Spot, b: Spot) => a.chapter === b.chapter && a.anchor === b.anchor
export type Section = { id: string; title: string; depth: number }
const isSection = (b: HTMLElement) => /^H[234]$/.test(b.tagName) || b.id === "book-practice"
const sectionTitle = (b: HTMLElement) =>
  b.id === "book-practice" ? "动手练习" : b.textContent?.trim() || ""
export function collect(article: HTMLElement) {
  const blocks = Array.from(
    article.querySelectorAll<HTMLElement>("[data-read-block],#book-practice"),
  )
  const sections = blocks
    .filter(isSection)
    .map((h) => ({ id: h.id, title: sectionTitle(h), depth: Number(h.tagName[1]) || 2 }))
  return { article, blocks, sections }
}
export type Article = ReturnType<typeof collect>
// Read the first visible paragraph instead of saving an absolute scroll offset.
// Paragraph IDs survive changes of width, type size and image loading.
export function locate(page: Article, chapter: Chapter) {
  const { article, blocks } = page
  const active = innerWidth < 901 ? 74 : 84
  let left = 0,
    right = blocks.length - 1
  while (left < right) {
    const mid = (left + right) >> 1
    if (blocks[mid].getBoundingClientRect().bottom > active) right = mid
    else left = mid + 1
  }
  const block = blocks[left]
  let i = left
  while (i > 0 && !isSection(blocks[i])) i--
  const anchor = block?.id ?? ""
  const section = i > 0 ? sectionTitle(blocks[i]) || chapter.title : chapter.title
  const progress = Math.round(
    readingProgress(scrollY, article.getBoundingClientRect().bottom + scrollY, innerHeight),
  )
  const spot: Spot = {
    chapter: chapter.id,
    section,
    anchor,
    progress,
    quote: brief(
      (
        block?.textContent?.trim() ||
        block?.getAttribute("alt") ||
        block?.querySelector("img")?.alt ||
        section
      ).replace(/\s+/g, " "),
      54,
    ),
  }
  return { spot, activeId: i > 0 ? blocks[i]?.id : "" }
}

export function reveal(id: string, flash = false) {
  if (!id) return
  if (id === "reader-start") {
    document.getElementById(id)?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: "instant" })
    return
  }
  const target = document.getElementById(id)
  if (!target) return
  let parent = target.closest("details")
  while (parent) {
    parent.open = true
    parent = parent.parentElement?.closest("details") ?? null
  }
  if (flash && target.classList.contains("is-collapsed"))
    target.querySelector<HTMLElement>(".callout-title")?.click()
  target.scrollIntoView({ block: "start", behavior: "instant" })
  if (flash && !matchMedia("(prefers-reduced-motion: reduce)").matches)
    target.animate([{ backgroundColor: "#f3e6bc" }, { backgroundColor: "transparent" }], {
      duration: 1800,
    })
}

export function watchTables(article: HTMLElement) {
  const tables = Array.from(article.querySelectorAll<HTMLTableElement>("table"))
  if (!tables.length) return
  const listeners = new AbortController()
  const hints = tables.map((table, i) => {
    const hint = document.createElement("div")
    hint.className = "table-guide"
    hint.id = "table-help-" + i
    hint.hidden = true
    table.before(hint)
    const update = () => {
      const wide = table.scrollWidth > table.clientWidth + 1
      hint.hidden = !wide
      if (wide) {
        table.tabIndex = 0
        table.setAttribute("aria-describedby", hint.id)
        hint.textContent =
          table.scrollLeft + table.clientWidth >= table.scrollWidth - 2
            ? "← 向左查看前面的列"
            : "左右滑动查看完整表格 ↔"
      } else {
        table.removeAttribute("tabindex")
        table.removeAttribute("aria-describedby")
      }
    }
    table.addEventListener("scroll", update, { passive: true, signal: listeners.signal })
    const watch = new ResizeObserver(update)
    watch.observe(table)
    update()
    return () => {
      watch.disconnect()
      hint.remove()
    }
  })
  return () => {
    listeners.abort()
    hints.forEach((stop) => stop())
  }
}
