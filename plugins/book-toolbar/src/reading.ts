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
  const bottom = article.getBoundingClientRect().bottom
  // Rounding to 100 too early would skip the end of a long chapter on return.
  const progress =
    bottom <= innerHeight + 1
      ? 100
      : Math.min(99, Math.round(readingProgress(scrollY, bottom + scrollY, innerHeight)))
  const spot: Spot = {
    chapter: chapter.id,
    section,
    anchor,
    progress,
    quote: brief(
      (
        block?.querySelector(":scope > summary")?.textContent?.trim() ||
        block?.querySelector(":scope > .katex > .katex-html")?.textContent?.trim() ||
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

// A browser Back gesture restores an individual visit. The homepage's single
// "continue" marker cannot distinguish multiple visits to the same chapter.
type View = { path: string; anchor: string; top: number; y: number; folds: string[] }

export function rememberView(page: Article, spot?: Spot) {
  const anchor = spot?.anchor || ""
  const top = document.getElementById(anchor)?.getBoundingClientRect().top ?? 0
  const folds = Array.from(page.article.querySelectorAll("details[open][id]"), (d) => d.id)
  const view: View = {
    path: location.pathname + location.search + location.hash,
    anchor,
    top,
    y: scrollY,
    folds,
  }
  try {
    history.replaceState({ ...history.state, readerView: view }, "")
  } catch {
    // A browser may disallow history updates. Normal links still work.
  }
}

export function restoreView(page: Article) {
  const view: View | undefined = history.state?.readerView
  if (
    !view ||
    view.path !== location.pathname + location.search + location.hash ||
    !Number.isFinite(view.y) ||
    !Number.isFinite(view.top) ||
    !Array.isArray(view.folds)
  )
    return false
  for (const item of page.article.querySelectorAll<HTMLDetailsElement>("details[id]"))
    item.open = view.folds.includes(item.id)
  const block = document.getElementById(view.anchor)
  const y =
    block && page.article.contains(block)
      ? scrollY + block.getBoundingClientRect().top - view.top
      : view.y
  window.scrollTo({ top: y, behavior: "instant" })
  return true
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
  if (flash && target instanceof HTMLDetailsElement) target.open = true
  target.scrollIntoView({ block: "start", behavior: "instant" })
  if (flash && !matchMedia("(prefers-reduced-motion: reduce)").matches)
    target.animate([{ backgroundColor: "#f3e6bc" }, { backgroundColor: "transparent" }], {
      duration: 1800,
    })
}

export function watchTables(article: HTMLElement, showRows: (table: HTMLTableElement) => void) {
  const tables = Array.from(article.querySelectorAll<HTMLTableElement>("table"))
  if (!tables.length) return
  const listeners = new AbortController()
  const hints = tables.map((table, i) => {
    const hint = document.createElement("div")
    hint.className = "table-guide"
    hint.id = "table-help-" + i
    hint.hidden = true
    const instruction = document.createElement("span")
    const button = document.createElement("button")
    button.type = "button"
    button.setAttribute("aria-haspopup", "dialog")
    button.textContent = "按行读表"
    button.addEventListener("click", () => showRows(table), { signal: listeners.signal })
    hint.append(instruction, button)
    table.before(hint)
    const update = () => {
      const wide = table.scrollWidth > table.clientWidth + 1
      const rows = table.rows.length > 1 && table.rows[0].cells.length > 1
      const tall = table.clientHeight > innerHeight * 0.85 && innerWidth < 901
      hint.hidden = !wide && !(tall && rows)
      button.hidden = !rows
      if (wide) {
        table.tabIndex = 0
        table.setAttribute("aria-describedby", hint.id)
        instruction.textContent =
          table.scrollLeft + table.clientWidth >= table.scrollWidth - 2
            ? "← 向左查看前面的列"
            : "左右滑动查看完整表格 ↔"
      } else {
        instruction.textContent = tall ? "表格较长，可逐行查看" : ""
        table.removeAttribute("tabindex")
        table.removeAttribute("aria-describedby")
      }
    }
    // A hint changes the article's height. Updating it in the ResizeObserver
    // delivery itself can interrupt ancestor observations in WebKit.
    let frame = 0
    const schedule = () => {
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0
          update()
        })
    }
    const options = { passive: true, signal: listeners.signal }
    table.addEventListener("scroll", schedule, options)
    window.addEventListener("resize", schedule, options)
    const watch = new ResizeObserver(schedule)
    watch.observe(table)
    update()
    return () => {
      cancelAnimationFrame(frame)
      watch.disconnect()
      hint.remove()
    }
  })
  return () => {
    listeners.abort()
    hints.forEach((stop) => stop())
  }
}
