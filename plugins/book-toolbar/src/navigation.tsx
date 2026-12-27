import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "preact/hooks"
import type { ComponentChildren } from "preact"
import { BookOpen, ChevronRight, List, Search, X } from "lucide-preact"
import { type Chapter, chapters, findChapter, type Mode } from "./book"
import { type Section } from "./reading"
import { search, type Passage } from "./search"
import { conceptFor, conceptTitle } from "./glossary"

export function Sheet({
  title,
  kind,
  close,
  children,
}: {
  title: string
  kind: string
  close: () => void
  children: ComponentChildren
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const d = dialog.current!
    d.showModal()
    const f = d.querySelector<HTMLElement>("[data-first-focus]")
    f?.focus({ preventScroll: true })
    // A software keyboard can shrink only the visual viewport. Keep results
    // scrollable above it even when the layout viewport has not resized.
    const viewport = kind === "search" ? window.visualViewport : null
    const fit = () => {
      if (viewport) d.style.setProperty("--visible-height", viewport.height + "px")
    }
    fit()
    viewport?.addEventListener("resize", fit)
    return () => {
      viewport?.removeEventListener("resize", fit)
      d.close()
    }
  }, [])
  return (
    <dialog
      ref={dialog}
      class={"reader-sheet " + kind + "-sheet"}
      id="reader-panel"
      aria-labelledby="reader-panel-title"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
    >
      <div class="reader-sheet-in">
        <header>
          <h2 id="reader-panel-title">{title}</h2>
          <button onClick={close} aria-label={kind === "search" ? "取消" : "关闭" + title}>
            {kind === "search" ? "取消" : <X />}
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

type DirectoryProps = {
  chapter: Chapter
  sections: Section[]
  activeId: string
  close?: () => void
  fixed?: "all" | "section"
}
export function Directory({ chapter, sections, activeId, close, fixed }: DirectoryProps) {
  const [tab, change] = useState<"all" | "section">(close && sections.length ? "section" : "all")
  const section = (fixed || tab) === "section"
  const list = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const frame = requestAnimationFrame(() => {
      const box = list.current
      const active = box?.querySelector("[aria-current]")
      if (!box || !active) return
      const b = box.getBoundingClientRect(),
        a = active.getBoundingClientRect()
      if (a.y < b.y || a.bottom > b.bottom) box.scrollTop += a.top - b.top - b.height * 0.25
    })
    return () => cancelAnimationFrame(frame)
  }, [section, section ? activeId : undefined, chapter.id])
  return (
    <nav class="reading-directory" aria-label={section ? "本章目录" : "全书章节"}>
      {fixed ? (
        <h2>{section ? "本章目录" : "全书目录"}</h2>
      ) : (
        <div class="dir-switch" role="group" aria-label="目录范围">
          <button aria-pressed={!section} onClick={() => change("all")}>
            <BookOpen />
            全书
          </button>
          <button aria-pressed={section} onClick={() => change("section")}>
            <List />
            本章
          </button>
        </div>
      )}
      <div class="directory-scroll" ref={list}>
        {section ? (
          <>
            <a
              class="dir-top"
              href="#reader-start"
              aria-current={!activeId ? "location" : undefined}
              onClick={close}
            >
              {chapter.name} · 回到开头 ↑
            </a>
            {sections.map((s) => (
              <a
                key={s.id}
                class={"section-link depth-" + s.depth}
                href={"#" + encodeURIComponent(s.id)}
                aria-current={activeId === s.id ? "location" : undefined}
                onClick={close}
              >
                {s.title}
              </a>
            ))}
            {sections.length === 0 && <p class="reader-hint">本页没有分节。</p>}
          </>
        ) : (
          chapters.map((c, i) => (
            <div key={c.id}>
              {chapters[i - 1]?.part !== c.part && <div class="dir-part">{c.part}</div>}
              <a
                class="chapter-link"
                href={c.url}
                onClick={close}
                aria-current={c.id === chapter.id ? "page" : undefined}
              >
                <span>
                  {/^chapter-(?!00)/.test(c.id) ? c.id.slice(-2) : c.name.replace("附录 ", "")}
                </span>
                <span>{c.title}</span>
              </a>
            </div>
          ))
        )}
      </div>
    </nav>
  )
}

let index: Passage[] | undefined
function Emphasis({ text, term }: { text: string; term: string }) {
  const i = text.toLowerCase().indexOf(term.toLowerCase())
  return i < 0 || !term ? (
    <>{text}</>
  ) : (
    <>
      {text.slice(0, i)}
      <mark>{text.slice(i, i + term.length)}</mark>
      {text.slice(i + term.length)}
    </>
  )
}

export function Find({
  initial,
  remember,
  close,
}: {
  initial: string
  remember: (v: string) => void
  close: () => void
}) {
  const [query, setQuery] = useState(initial)
  const input = useRef<HTMLInputElement>(null)
  const [state, setState] = useState(index ? "ready" : "loading")
  const [selected, pick] = useState(0)
  const container = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (state !== "loading") return
    const ctrl = new AbortController()
    fetch("/static/reader-index.json", { signal: ctrl.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error("index")
        const rows = await r.json()
        if (!Array.isArray(rows) || rows.length === 0) throw new Error("empty")
        index = rows
        setState("ready")
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setState("failed")
      })
    return () => ctrl.abort()
  }, [state])
  const hits = useMemo(
    () => (state === "ready" && index ? search(index, query) : []),
    [query, state],
  )
  function update(next: string) {
    setQuery(next)
    remember(next)
    pick(0)
    if (container.current) container.current.scrollTop = 0
  }
  const term = query.trim()
  const definition = conceptFor(term)
  const highlight = definition
    ? [definition.name, ...definition.aliases].find((n) =>
        term.toLowerCase().includes(n.toLowerCase()),
      ) || term
    : term
  return (
    <div class="find">
      <div class="query-box">
        <Search />
        <input
          aria-label="搜索全书"
          ref={input}
          data-first-focus
          placeholder="搜章节、概念或书中原话"
          value={query}
          maxLength={70}
          autoComplete="off"
          onInput={(e) => update(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.isComposing || !hits.length) return
            if (e.key === "Enter") {
              e.preventDefault()
              container.current?.querySelectorAll("a")[selected]?.click()
            } else if (["ArrowDown", "ArrowUp"].includes(e.key)) {
              e.preventDefault()
              const i = (selected + (e.key === "ArrowDown" ? 1 : hits.length - 1)) % hits.length
              pick(i)
              container.current?.querySelectorAll("a")[i]?.scrollIntoView({ block: "nearest" })
            }
          }}
        />
        {query && (
          <button
            aria-label="清除搜索"
            onClick={() => {
              update("")
              input.current?.focus()
            }}
          >
            <X />
          </button>
        )}
      </div>
      {!term ? (
        <div class="find-suggestions">
          <span>试着查一查</span>
          {["什么是折旧", "ROIC", "自由现金流", "安全边际", "折旧为什么加回来", "投资备忘录"].map(
            (q) => (
              <button
                key={q}
                onClick={() => {
                  update(q)
                  input.current?.focus()
                }}
              >
                {q}
              </button>
            ),
          )}
        </div>
      ) : (
        <>
          <div class="find-results" ref={container}>
            {definition && (
              <section class="concept-reading" aria-label="词语解释">
                <strong>{conceptTitle(definition)}</strong>
                <p>{definition.meaning}</p>
                <p>{definition.example}</p>
              </section>
            )}
            <div class="find-status" role="status">
              {state === "failed" ? (
                <>
                  索引加载失败。<button onClick={() => setState("loading")}>重新加载</button>
                </>
              ) : state === "loading" ? (
                "正在查阅全书…"
              ) : !hits.length ? (
                "没有找到匹配的段落。换个短一点的词试试。"
              ) : (
                "匹配到 " +
                hits.length +
                (hits.length === 20 ? " 条相关内容（最多显示 20 条）" : " 条相关内容")
              )}
            </div>
            {hits.map((h, i) => (
              <a
                key={h.chapter + "#" + h.anchor}
                data-reader-hit=""
                href={"/" + h.chapter + "#" + encodeURIComponent(h.anchor)}
                class={selected === i ? "picked" : ""}
                onClick={close}
              >
                <small>{findChapter(h.chapter)?.name}</small>
                <strong>
                  <Emphasis text={h.heading} term={highlight} />
                </strong>
                <span>
                  <Emphasis text={h.excerpt} term={highlight} />
                </span>
              </a>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

type TypePrefs = { font: number; spacing: number }
type SettingsProps = {
  width: number
  mode: Mode
  setMode: (mode: Mode) => void
  prefs: TypePrefs
  setPrefs: (p: TypePrefs) => void
}
export function Preferences({ mode, width, setMode, prefs, setPrefs }: SettingsProps) {
  return (
    <div class="reader-settings">
      <div class="font-picker">
        <strong>正文字号</strong>
        <div>
          <button
            aria-label="减小字号"
            disabled={prefs.font <= -2}
            onClick={() => setPrefs({ ...prefs, font: prefs.font - 1 })}
          >
            A−
          </button>
          <span aria-live="polite">{(width < 901 ? 17 : 18) + prefs.font * 2}</span>
          <button
            aria-label="增大字号"
            disabled={prefs.font >= 2}
            onClick={() => setPrefs({ ...prefs, font: prefs.font + 1 })}
          >
            A+
          </button>
        </div>
      </div>
      <div class="reader-choice">
        <strong>行距</strong>
        <div>
          {["紧凑", "标准", "宽松"].map((s, i) => (
            <button
              key={s}
              aria-pressed={prefs.spacing === i}
              onClick={() => setPrefs({ ...prefs, spacing: i })}
            >
              {s}
            </button>
          ))}
        </div>
      </div>
      {width >= 901 && (
        <div class="reader-choice">
          <strong>页面布局</strong>
          <div>
            {(["two", "three", "focus"] as const).map(
              (m) =>
                (width >= 1260 || m !== "three") && (
                  <button
                    key={m}
                    data-layout-choice={m}
                    aria-pressed={mode === m}
                    onClick={() => setMode(m)}
                  >
                    {{ two: "两栏", three: "三栏", focus: "专注" }[m]}
                  </button>
                ),
            )}
          </div>
        </div>
      )}
      <blockquote>先看懂这家店，再想想它值多少钱。</blockquote>
      <button
        class="reset-type"
        onClick={() => {
          setPrefs({ font: 0, spacing: 1 })
          setMode("two")
        }}
      >
        恢复默认设置 <ChevronRight />
      </button>
    </div>
  )
}
