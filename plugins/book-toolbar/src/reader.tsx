import { render } from "preact"
import { createPortal } from "preact/compat"
import { useLayoutEffect, useRef, useState } from "preact/hooks"
import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  ChevronRight,
  Leaf,
  List,
  NotebookPen,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings2,
} from "lucide-preact"
import {
  brief,
  chapters,
  effectiveMode,
  findChapter,
  spotUrl,
  type Chapter,
  type Spot,
  type Mode,
  type Decision,
} from "./book"
import {
  collect,
  initialMode,
  keys,
  loadLast,
  loadLog,
  loadMarks,
  loadTypography,
  locate,
  persist,
  rememberView,
  restoreView,
  reveal,
  sameSpot,
  saveMode,
  type Article,
} from "./reading"
import { Directory, Find, Preferences, Sheet } from "./navigation"
import { DecisionCard, Journal, PaperNote } from "./journal"
import { StudyTools } from "./study"

type Panel = "search" | "journal" | "directory" | "settings"
const names: Record<Panel, string> = {
  search: "搜索全书",
  journal: "阅读手记",
  directory: "目录",
  settings: "阅读设置",
}
let previousQuery = ""
const hashId = () => {
  try {
    return decodeURIComponent(location.hash.slice(1))
  } catch {
    return ""
  }
}

function Reader({ chapter, page }: { chapter?: Chapter; page: Article }) {
  const [panel, setPanel] = useState<Panel | null>(null)
  const close = () => setPanel(null)
  const [width, resize] = useState(innerWidth)
  const [preferred, choose] = useState(initialMode)
  const [prefs, change] = useState(loadTypography)
  const mode = effectiveMode(preferred, width)
  const [last, setLast] = useState(loadLast)
  const [marks, mark] = useState(loadMarks)
  const [log, write] = useState(loadLog)
  const [position, move] = useState(() => (chapter ? locate(page, chapter) : null))
  const [message, notify] = useState("")
  const [temporary, warn] = useState(false)
  const [dismissed, dismiss] = useState(false)
  const timeout = useRef<number>()
  const suppress = useRef(false)
  const active = position?.activeId || ""
  const spot = position?.spot
  const marked = !!spot && marks.some((m) => sameSpot(m, spot))
  const left = document.querySelector<HTMLDivElement>(".sidebar.left")
  const right = document.querySelector<HTMLDivElement>(".sidebar.right")
  const question = document.getElementById("decision-slot")
  const resume = document.getElementById("resume-slot")
  const paper = document.getElementById("paper-note")
  const stage = chapter?.id ?? "home"
  const remembered = last && findChapter(last.chapter)
  const finished = !!remembered && last?.progress === 100
  const next = remembered && finished ? chapters[chapters.indexOf(remembered) + 1] : undefined
  const store = (key: string, value: unknown) => {
    if (!persist(key, value)) warn(true)
  }
  const setMarks = (items: Spot[]) => {
    mark(items)
    store(keys.marks, items)
  }
  const updateLog = (items: Decision[]) => {
    write(items)
    store(keys.log, items)
  }
  function info(text: string) {
    notify(text)
    clearTimeout(timeout.current)
    timeout.current = window.setTimeout(() => notify(""), 2600)
  }
  function toggleMark() {
    if (!chapter) return
    const here = locate(page, chapter).spot
    const exists = marks.some((m) => sameSpot(m, here))
    setMarks(exists ? marks.filter((m) => !sameSpot(m, here)) : [here, ...marks])
    info(exists ? "已移除书签" : "已添加书签，可在手记里查看")
  }
  // A new line height or column width can move the current paragraph many screens.
  const beforeLayout = useRef<{ element: HTMLElement; top: number } | null>(null)
  const keepPlace = () => {
    if (!chapter || scrollY < 60 || beforeLayout.current) return
    const element = document.getElementById(locate(page, chapter).spot.anchor)
    if (element) beforeLayout.current = { element, top: element.getBoundingClientRect().top }
  }
  const chooseMode = (m: Mode) => {
    if (mode !== m) keepPlace()
    choose(m)
    if (!saveMode(m)) warn(true)
  }

  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.readingLayout = mode
    root.style.setProperty("--reader-size", (width < 901 ? 17 : 18) + 2 * prefs.font + "px")
    root.style.setProperty("--reader-spacing", String([1.65, 1.95, 2.22][prefs.spacing]))
    const before = beforeLayout.current
    if (before) {
      beforeLayout.current = null
      const offset = before.element.getBoundingClientRect().top - before.top
      if (Math.abs(offset) > 1) window.scrollBy({ top: offset, behavior: "instant" })
    }
  }, [mode, width, prefs])
  useLayoutEffect(() => {
    if (chapter || !last) return
    const row = document.querySelector<HTMLElement>(
      '.book-directory-item[data-chapter="' + last.chapter + '"]',
    )
    if (row) row.dataset.recent = "true"
    return () => {
      if (row) delete row.dataset.recent
    }
  }, [last, chapter])

  useLayoutEffect(() => {
    let frame = 0,
      saveTimer = 0
    const ctrl = new AbortController()
    const { signal } = ctrl
    let previous = ""
    // popstate changes the active history entry before Quartz swaps the DOM.
    // Don't write the outgoing chapter's offset into the incoming entry.
    let leaving = false
    window.addEventListener(
      "popstate",
      () => {
        leaving = true
      },
      { signal, capture: true },
    )
    const save = () => {
      if (leaving || !page.article.isConnected) return
      const spot = chapter ? locate(page, chapter).spot : undefined
      rememberView(page, spot)
      if (!spot || suppress.current) return
      const next = spot.anchor + "-" + spot.progress
      if (next === previous) return
      previous = next
      store(keys.resume, spot)
      setLast(spot)
    }
    const update = () => {
      frame = 0
      if (!chapter) return
      const now = locate(page, chapter)
      move((old) =>
        old?.spot.anchor === now.spot.anchor && old.spot.progress === now.spot.progress ? old : now,
      )
      clearTimeout(saveTimer)
      saveTimer = window.setTimeout(save, 350)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const onResize = () => {
      resize(innerWidth)
      onScroll()
    }
    const shared = (event?: StorageEvent) => {
      const key = event?.key
      if (!key || key === keys.resume) setLast(loadLast())
      if (!key || key === keys.log) write(loadLog())
      if (!key || key === keys.marks) mark(loadMarks())
      if (!key || key === keys.mode) choose(initialMode())
      if (!key || key === keys.type) change(loadTypography())
    }
    const changePage = () => {
      shared()
      onResize()
    }
    const keyboard = (e: KeyboardEvent) => {
      if (e.isComposing || e.altKey || document.querySelector("dialog[open]")) return
      if ((e.target as HTMLElement)?.closest("input,textarea,select,[contenteditable=true]")) return
      if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") || e.key === "/") {
        e.preventDefault()
        setPanel("search")
      }
    }
    const click = (e: MouseEvent) => {
      const link = (e.target as HTMLElement)?.closest<HTMLAnchorElement>("a[href]")
      if (
        !link ||
        link.hasAttribute("data-footnote-ref") ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.shiftKey
      )
        return
      // Save before the router scrolls, including same-page section links.
      if (!link.download && link.target !== "_blank" && link.origin === location.origin) save()
      if (link.pathname === location.pathname && link.hash) {
        requestAnimationFrame(() => {
          if (!signal.aborted) reveal(hashId(), link.hasAttribute("data-reader-hit"))
        })
      }
    }
    document.addEventListener("keydown", keyboard, { signal })
    document.addEventListener("click", click, { signal, capture: true })
    window.addEventListener("scroll", onScroll, { signal, passive: true })
    window.addEventListener("resize", onResize, { signal })
    window.addEventListener("pagehide", save, { signal })
    window.addEventListener("pageshow", changePage, { signal })
    window.addEventListener("storage", shared, { signal })
    document.addEventListener(
      "visibilitychange",
      () => {
        if (document.hidden) save()
      },
      { signal },
    )
    document.addEventListener("prenav", save, { signal, capture: true })
    const observer = new ResizeObserver(onScroll)
    observer.observe(page.article)
    const focus = hashId()
    const startY = window.scrollY
    const first = requestAnimationFrame(() => {
      if (!restoreView(page) && focus && (scrollY === startY || scrollY === 0)) reveal(focus, true)
      update()
    })
    return () => {
      cancelAnimationFrame(frame)
      cancelAnimationFrame(first)
      clearTimeout(saveTimer)
      clearTimeout(timeout.current)
      observer.disconnect()
      ctrl.abort()
    }
  }, [page, chapter])
  const open = (key: Panel) => () => setPanel(key)
  const dirBtn = chapter && mode === "single"
  return (
    <>
      <header class="book-toolbar" aria-label="书站导航">
        <div class="bar-inner">
          <div class="bar-left">
            <a href="/" class="book-toolbar__leaf" aria-label="青禾茶铺首页">
              <span>
                <Leaf aria-hidden="true" />
              </span>
              <strong>青禾茶铺</strong>
            </a>
            {chapter &&
              (!dirBtn ? (
                <button
                  class="bar-icon sidebar-hide"
                  title={mode === "focus" ? "展开目录" : "收起目录"}
                  aria-label={mode === "focus" ? "展开目录" : "收起目录"}
                  onClick={() => chooseMode(mode === "focus" ? "two" : "focus")}
                >
                  {mode === "focus" ? <PanelLeftOpen /> : <PanelLeftClose />}
                </button>
              ) : (
                <button
                  class="open-directory"
                  aria-expanded={panel === "directory"}
                  aria-controls={panel === "directory" ? "reader-panel" : undefined}
                  onClick={open("directory")}
                >
                  <List />
                  目录
                </button>
              ))}
          </div>
          {chapter ? (
            <div class="chapter-location">
              <span class="book-toolbar__chapter">{chapter.name}</span>
              <span class="active-section">
                {brief(position?.spot.section || chapter.title, 20)}
              </span>
            </div>
          ) : (
            <nav class="home-shortcuts" aria-label="书站导览">
              <a href="#book-directory">全书目录</a>
              <a href="#book-practice">练习区</a>
            </nav>
          )}
          <nav class="bar-tools" aria-label="阅读工具">
            <button aria-label="搜索" onClick={open("search")} title="搜索全书 (⌘ / Ctrl + K)">
              <Search />
              <span>搜索</span>
            </button>
            {chapter && (
              <button
                aria-pressed={marked}
                class="bar-icon"
                aria-label={marked ? "移除当前书签" : "添加书签"}
                title={marked ? "移除当前书签" : "添加书签"}
                onClick={toggleMark}
              >
                {marked ? <BookmarkCheck /> : <Bookmark />}
              </button>
            )}
            <button onClick={open("journal")} aria-label="阅读手记" title="阅读手记">
              <NotebookPen />
              <span>手记</span>
            </button>
            {chapter && (
              <button
                class="bar-icon"
                onClick={open("settings")}
                aria-label="阅读设置"
                title="阅读设置"
              >
                <Settings2 />
              </button>
            )}
          </nav>
        </div>
        {chapter && (
          <div
            class="book-reading-meter"
            role="progressbar"
            aria-label="本章阅读进度"
            aria-valuenow={spot?.progress || 0}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <span style={{ width: (spot?.progress || 0) + "%" }} />
          </div>
        )}
      </header>
      {chapter &&
        left &&
        (mode === "two" || mode === "three") &&
        createPortal(
          <>
            <a class="skip-to-reader" href="#reader-start">
              跳到正文
            </a>
            <Directory
              chapter={chapter}
              sections={page.sections}
              activeId={active}
              fixed={mode === "three" ? "all" : undefined}
            />
            <div class="rail-foot">
              <BookOpen />
              <span>本章已读 {spot?.progress}%</span>
            </div>
          </>,
          left,
        )}
      {chapter &&
        right &&
        mode === "three" &&
        createPortal(
          <Directory
            chapter={chapter}
            sections={page.sections}
            activeId={active}
            fixed="section"
          />,
          right,
        )}
      {!chapter &&
        last &&
        remembered &&
        resume &&
        createPortal(
          finished && !next ? (
            <div class="book-finish">
              <button class="continue-book" onClick={open("journal")}>
                <NotebookPen />
                <span>
                  <small>已读到最后一页</small>
                  <strong>回顾我的阅读手记</strong>
                </span>
                <ChevronRight />
              </button>
              <a href="/practice/#memo" data-router-ignore="">
                写一份投资备忘录 <ChevronRight />
              </a>
            </div>
          ) : (
            <a class="continue-book" href={next?.url ?? spotUrl(last)}>
              <BookOpen />
              <span>
                <small>
                  {next
                    ? remembered.name + "已读完 · 接着读" + next.name
                    : "继续阅读 · " + remembered.name + "　" + last.progress + "%"}
                </small>
                <strong>{brief(next?.title ?? last.section, 25)}</strong>
              </span>
              <ChevronRight />
            </a>
          ),
          resume,
        )}
      {paper &&
        createPortal(
          <PaperNote
            log={log}
            onChange={updateLog}
            preface={stage === "preface"}
            temporary={temporary}
            review={open("journal")}
          />,
          paper,
        )}
      {question &&
        createPortal(
          <DecisionCard
            stage={stage}
            log={log}
            onChange={updateLog}
            review={open("journal")}
            temporary={temporary}
            firstVisit={!chapter && !last}
          />,
          question,
        )}
      {chapter && <StudyTools article={page.article} />}
      {message && (
        <div class="reader-toast" role="status">
          {message}
        </div>
      )}
      {temporary && !dismissed && !panel && (
        <div class="reader-toast" role="alert">
          本机存储不可用，记录仅在当前页面有效。
          <button onClick={() => dismiss(true)}>知道了</button>
        </div>
      )}
      {panel && (
        <Sheet kind={panel} title={names[panel]} close={close}>
          {panel === "settings" && (
            <Preferences
              mode={mode as Mode}
              width={width}
              setMode={chooseMode}
              prefs={prefs}
              setPrefs={(p) => {
                keepPlace()
                change(p)
                store(keys.type, p)
              }}
            />
          )}
          {panel === "search" && (
            <Find
              initial={previousQuery}
              remember={(v) => {
                previousQuery = v
              }}
              close={close}
            />
          )}
          {panel === "directory" && chapter && (
            <Directory chapter={chapter} activeId={active} sections={page.sections} close={close} />
          )}
          {panel === "journal" && (
            <Journal
              currentPage={stage}
              marks={marks}
              log={log}
              last={last}
              close={close}
              clearLast={() => {
                suppress.current = true
                setLast(null)
                store(keys.resume, null)
              }}
              setMarks={setMarks}
              onChange={updateLog}
            />
          )}
          {temporary && (
            <p role="alert" class="reader-hint">
              本机存储不可用，关闭后可能丢失记录。
            </p>
          )}
        </Sheet>
      )}
    </>
  )
}
let mounted: HTMLElement | null = null
function install() {
  const host = document.getElementById("reader-ui")
  const article = document.querySelector<HTMLElement>(".center > article")
  if (!host || !article || host === mounted) return
  const chapter = findChapter(host.dataset.page || "")
  if (chapter) {
    article.id ||= "reader-start"
    article.tabIndex = -1
  }
  mounted = host
  host.replaceChildren()
  render(<Reader chapter={chapter} page={collect(article)} />, host)
}
document.addEventListener("prenav", () => {
  if (mounted) render(null, mounted)
  mounted = null
})
document.addEventListener("nav", install)
install()
