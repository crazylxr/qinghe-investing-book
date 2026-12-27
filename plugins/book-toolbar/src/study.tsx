import { useLayoutEffect, useRef, useState } from "preact/hooks"
import { Minus, Plus, Scan } from "lucide-preact"
import { addGlossary, conceptFor, conceptTitle, type Concept } from "./glossary"
import { Sheet } from "./navigation"
import { watchTables } from "./reading"

type Reference =
  | { kind: "concept"; item: Concept }
  | { kind: "note"; target: HTMLElement; index: string }
  | { kind: "diagram"; image: HTMLImageElement }
  | { kind: "rows"; table: HTMLTableElement }

function Footnote({ target }: { target: HTMLElement }) {
  const slot = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    // Keep the book's actual source links and emphasis without duplicating anchor IDs.
    const copy = target.cloneNode(true) as HTMLElement
    copy.querySelectorAll("[data-footnote-backref]").forEach((el) => el.remove())
    copy.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"))
    slot.current!.replaceChildren(...copy.childNodes)
  }, [target])
  return <div class="note-copy" ref={slot} />
}

function TableRows({ table }: { table: HTMLTableElement }) {
  const [header, ...rows] = Array.from(table.rows)
  const titles = Array.from(header.cells, (c) => c.textContent?.trim() ?? "")
  const [index, choose] = useState(0)
  const cells = Array.from(rows[index].cells, (c) => c.textContent?.trim() ?? "")
  const content = useRef<HTMLDivElement>(null)
  const show = (next: number) => {
    choose(next)
    if (content.current) content.current.scrollTop = 0
  }
  return (
    <div class="row-reader">
      <div class="row-choice">
        <label>
          {titles[0] || "选择一行"}
          <select
            aria-label="选择一行"
            value={index}
            onChange={(e) => show(Number(e.currentTarget.value))}
          >
            {rows.map((r, i) => (
              <option value={i} key={i}>
                {i + 1}　{r.cells[0]?.textContent?.trim() || "第 " + (i + 1) + " 行"}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div ref={content} class="row-data" tabIndex={0} aria-live="polite" aria-atomic="true">
        <h3>{cells[0] || "第 " + (index + 1) + " 行"}</h3>
        <dl>
          {cells.slice(1).map((value, i) => (
            <div key={i}>
              <dt>{titles[i + 1] || "第 " + (i + 2) + " 列"}</dt>
              <dd>{value || <span class="reader-hint">未填写</span>}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div class="row-step">
        <button disabled={!index} onClick={() => show(index - 1)}>
          上一行
        </button>
        <span>
          {index + 1} / {rows.length}
        </span>
        <button disabled={index === rows.length - 1} onClick={() => show(index + 1)}>
          下一行
        </button>
      </div>
    </div>
  )
}

function Diagram({ image }: { image: HTMLImageElement }) {
  const windowRef = useRef<HTMLDivElement>(null)
  const [scale, zoom] = useState(1)
  function resize(next: number) {
    const view = windowRef.current!
    // Start an enlargement at the first label. Once the reader has panned,
    // keep the detail under the center of the viewer in view.
    const left =
      view.scrollLeft > 0 ? (view.scrollLeft + view.clientWidth / 2) / view.scrollWidth : 0
    const top =
      view.scrollTop > 0 ? (view.scrollTop + view.clientHeight / 2) / view.scrollHeight : 0
    zoom(next)
    requestAnimationFrame(() => {
      if (!view.isConnected) return
      view.scrollLeft = view.scrollWidth * left - view.clientWidth / 2
      view.scrollTop = next === 1 ? 0 : view.scrollHeight * top - view.clientHeight / 2
    })
  }
  return (
    <div class="diagram-view">
      <div class="diagram-controls">
        <button aria-label="缩小图解" disabled={scale === 1} onClick={() => resize(scale - 0.5)}>
          <Minus />
        </button>
        <span aria-live="polite">{scale * 100}%</span>
        <button aria-label="放大图解" disabled={scale === 3} onClick={() => resize(scale + 0.5)}>
          <Plus />
        </button>
        <button onClick={() => resize(1)}>
          <Scan />
          适应宽度
        </button>
      </div>
      <div
        class="diagram-scroll"
        aria-label="图解，可滚动查看"
        role="region"
        tabIndex={0}
        ref={windowRef}
      >
        <img
          width={image.width}
          height={image.height}
          style={{ width: scale * 100 + "%" }}
          src={image.currentSrc || image.src}
          alt={image.alt}
        />
      </div>
      <div class="reader-hint">可用上方按钮调整大小，滑动查看细节。</div>
    </div>
  )
}

function enableFigures(article: HTMLElement, show: (ref: Reference) => void) {
  const remove: Array<() => void> = []
  for (const image of article.querySelectorAll<HTMLImageElement>("img.book-knowledge-figure")) {
    const button = document.createElement("button")
    button.className = "open-diagram"
    button.type = "button"
    button.textContent = "放大看图"
    button.setAttribute("aria-haspopup", "dialog")
    const open = () => show({ kind: "diagram", image })
    button.addEventListener("click", open)
    image.addEventListener("click", open)
    image.classList.add("can-zoom")
    image.after(button)
    remove.push(() => {
      image.classList.remove("can-zoom")
      image.removeEventListener("click", open)
      button.remove()
    })
  }
  return () => remove.forEach((fn) => fn())
}

export function StudyTools({ article }: { article: HTMLElement }) {
  const [current, show] = useState<Reference | null>(null)
  const close = () => show(null)
  useLayoutEffect(() => {
    const removeTerms = addGlossary(article)
    const removeFigures = enableFigures(article, show)
    const stopTables = watchTables(article, (table) => show({ kind: "rows", table }))
    function onReference(event: MouseEvent) {
      if (event.ctrlKey || event.altKey || event.shiftKey || event.metaKey || event.button !== 0)
        return
      const el = (event.target as HTMLElement)?.closest<HTMLElement>(
        "button.explain-term, a[data-footnote-ref]",
      )
      if (!el || !article.contains(el)) return
      if (el instanceof HTMLAnchorElement) {
        const target = document.getElementById(el.hash.slice(1))
        if (!target || !target.closest(".footnotes")) return
        event.preventDefault()
        // The book router would otherwise replace the reading position with the footer.
        event.stopPropagation()
        show({ kind: "note", target, index: el.textContent?.trim() || "" })
      } else {
        const item = conceptFor(el.textContent || "")
        if (item) show({ kind: "concept", item })
      }
    }
    article.addEventListener("click", onReference, true)
    return () => {
      article.removeEventListener("click", onReference, true)
      removeTerms()
      removeFigures()
      stopTables?.()
    }
  }, [article])
  if (!current) return null
  const title =
    current.kind === "note"
      ? "脚注 " + current.index
      : current.kind === "concept"
        ? conceptTitle(current.item)
        : current.kind === "diagram"
          ? "查看图解"
          : "按行读表"
  return (
    <Sheet title={title} kind={current.kind} close={close}>
      {current.kind === "diagram" ? (
        <Diagram image={current.image} />
      ) : current.kind === "rows" ? (
        <TableRows table={current.table} />
      ) : (
        <div class="reading-aside">
          {current.kind === "note" ? (
            <Footnote target={current.target} />
          ) : (
            <>
              <p>{current.item.meaning}</p>
              <p class="tea-example">{current.item.example}</p>
            </>
          )}
          <button class="reader-action" onClick={close}>
            回到原文
          </button>
        </div>
      )}
    </Sheet>
  )
}
