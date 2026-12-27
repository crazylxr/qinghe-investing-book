import { useContext, useState } from "preact/hooks"
import { Origin } from "./route"
import type { ComponentChildren } from "preact"

export const fmt = (n: number, digits = 2) =>
  (Math.abs(n) < 0.5 * 10 ** -digits ? 0 : n)
    .toLocaleString("zh-CN", { minimumFractionDigits: digits, maximumFractionDigits: digits })
    .replace("-", "−")
export const signed = (n: number, digits = 2) =>
  (n >= 0.5 * 10 ** -digits ? "+" : "") + fmt(n, digits)

export function Icon({
  name,
}: {
  name:
    | "reset"
    | "arrow"
    | "book"
    | "download"
    | "check"
    | "edit"
    | "external"
    | "print"
    | "trash"
    | "copy"
    | "down"
}) {
  const d = {
    reset: "M3 11a9 9 0 1 1 2.6 7 M3 4v7h7",
    arrow: "M4 12h16m-7-7 7 7-7 7",
    book: "M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14",
    download: "M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4",
    check: "M4 12l5 5L20 6",
    edit: "M4 15 16 3l5 5-12 12-6 1 1-6ZM13 6l5 5",
    external: "M13 4h7v7M20 4 9 15M10 5H4v15h15v-6",
    print: "M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6Z",
    trash: "M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7",
    copy: "M8 8h12v13H8zM4 16H3V3h12v1",
    down: "M6 9l6 6 6-6",
  }[name]
  return (
    <svg
      class="icon"
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={d} />
    </svg>
  )
}

export function Parameters({
  title,
  reset,
  children,
}: {
  title: string
  reset: () => void
  children: ComponentChildren
}) {
  return (
    <section class="panel controls">
      <div class="row">
        <h2>{title}</h2>
        <button class="text-button" onClick={reset}>
          <Icon name="reset" />
          重置
        </button>
      </div>
      {children}
    </section>
  )
}

type SliderProps = {
  label: string
  unit: string
  min: number
  max: number
  step: number
  value: number
  set: (v: number) => void
}
export function Slider({ label, unit, min, max, step, value, set }: SliderProps) {
  const [draft, write] = useState<string | null>(null)
  const digits = (String(step).split(".")[1] ?? "").length
  const valid = (s: string) =>
    s.trim() !== "" &&
    Number.isFinite(+s) &&
    +s >= min &&
    +s <= max &&
    +s === Number((+s).toFixed(digits))
  const bad = draft !== null && !valid(draft)
  return (
    <div class="slider">
      <label class="row">
        <span>{label}</span>
        <span class="numeric">
          <input
            type="number"
            inputMode="decimal"
            aria-label={label}
            value={draft ?? value}
            min={min}
            max={max}
            step={10 ** -digits}
            aria-invalid={bad}
            onFocus={(e) => e.currentTarget.select()}
            onInput={(e) => {
              const raw = e.currentTarget.value
              write(raw)
              if (valid(raw)) set(+raw)
            }}
            onBlur={(e) => {
              write(null)
              e.currentTarget.value = String(value)
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur()
            }}
          />
          <span>{unit}</span>
        </span>
      </label>
      <input
        type="range"
        aria-label={label + "滑块"}
        aria-valuetext={value + " " + unit}
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ "--level": ((value - min) / (max - min)) * 100 + "%" }}
        onInput={(e) => {
          write(null)
          set(+e.currentTarget.value)
        }}
      />
      {bad && (
        <small role="alert">
          请输入 {min} 至 {max} 的数值{digits ? "，最多 " + digits + " 位小数" : "（整数）"}。暂按{" "}
          {value} 计算。
        </small>
      )}
    </div>
  )
}

type Metric = [label: string, value: string, unit?: string]
export function Results({
  name,
  metrics,
  note,
}: {
  name: string
  metrics: Metric[]
  note: string
}) {
  return (
    <section aria-label={name} class="results" aria-live="polite" aria-atomic="true">
      <div class="metrics">
        {metrics.map(([label, value, unit]) => (
          <div key={label}>
            <span>{label}</span>
            <strong class={value.length > 6 ? "long" : ""}>
              {value}
              <small>{unit}</small>
            </strong>
          </div>
        ))}
      </div>
      <div class="note">{note}</div>
    </section>
  )
}

export function Ledger({ title, rows }: { title: string; rows: Array<[string, number, string?]> }) {
  return (
    <table class="ledger">
      <caption>{title}</caption>
      <tbody>
        {rows.map(([label, amount, unit]) => (
          <tr key={label}>
            <th scope="row">{label}</th>
            <td>
              {fmt(amount)}
              {unit}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function Reading({ links, next }: { links: [string, string][]; next?: [string, string] }) {
  const from = useContext(Origin)
  if (from) {
    const { chapter, next } = from
    return (
      <nav class="reading chapter-return" aria-label="继续读书">
        <div>
          <Icon name="book" />
          <a href={chapter.url + "#book-practice"}>回到{chapter.name}刚才的位置</a>
        </div>
        <a class="primary" href={next?.url || "/#book-directory"}>
          {next ? "继续阅读" + next.name : "回到全书目录"} <Icon name="arrow" />
        </a>
      </nav>
    )
  }
  return (
    <div class="reading">
      <div>
        <Icon name="book" />
        {links.map(([url, title]) => (
          <a key={url} href={"/" + url}>
            {title}
          </a>
        ))}
      </div>
      {next && (
        <a class="primary" href={"#" + next[0]}>
          {next[1]} <Icon name="arrow" />
        </a>
      )}
    </div>
  )
}
