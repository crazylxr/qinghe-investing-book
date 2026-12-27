import { useState } from "preact/hooks"
import { ArrowDownToLine, Bookmark, Check, ChevronRight, NotebookPen, Trash2 } from "lucide-preact"
import {
  decisions,
  findChapter,
  journalText,
  spotUrl,
  stageTitle,
  stages,
  type Decision,
  type Spot,
} from "./book"
import { sameSpot } from "./reading"

export const ordered = (items: Decision[]) =>
  [...items].sort((a, b) => stages.indexOf(a.stage) - stages.indexOf(b.stage))
type Choices = { log: Decision[]; onChange: (log: Decision[]) => void }
export function DecisionCard({
  stage,
  log,
  onChange,
  review,
  preface,
  temporary,
  firstVisit,
}: {
  stage: string
  review: () => void
  preface?: boolean
  temporary?: boolean
  firstVisit?: boolean
} & Choices) {
  const current = log.find((d) => d.stage === stage)
  const previous = ordered(log)
    .filter((d) => stages.indexOf(d.stage) < stages.indexOf(stage))
    .at(-1)
  const [editing, edit] = useState(false)
  const home = stage === "home"
  const text = {
    "chapter-02": "看完现金流，80 万元还值得付吗？",
    "chapter-09": "重新看这份报价，你会接手吗？",
    "chapter-11": "再回到茶铺门口。80 万元，你接吗？",
  }[stage]
  const save = (choice: string, reason = "") => {
    const date = new Date().toLocaleDateString("zh-CN")
    onChange([...log.filter((d) => d.stage !== stage), { stage, choice, reason, date }])
  }
  if (stage === "conclusion") {
    return (
      <div class="decision-card decision-finish">
        <span class="reader-kicker">回看这一路</span>
        <strong>{log.length > 1 ? "最初的决定，和现在一样吗？" : "把读过的故事留在手记里"}</strong>
        <p>
          {log.length
            ? "你已经记录了 " + log.length + " 次判断。回看每次选择和理由，也可以保存成一份文件。"
            : "可以从首页开始记录，也可以随时在这里回看已收藏的段落。"}
        </p>
        <button onClick={review} class="reader-action">
          查看阅读手记 <ChevronRight />
        </button>
      </div>
    )
  }
  return (
    <div class={"decision-card" + (home ? " first-judgement" : "")}>
      {!home && (
        <>
          <span class="reader-kicker">
            <NotebookPen /> 我的判断
          </span>
          <strong class="decision-title">{text}</strong>
          {previous && (
            <p class="decision-last">
              {stageTitle(previous.stage)}，你选了「{previous.choice}」
              {previous.reason && " · " + previous.reason}
            </p>
          )}
        </>
      )}
      {firstVisit && !current && (
        <small class="decision-tip">可以凭直觉选，也可以直接开始读。</small>
      )}
      {preface && !editing && current?.reason && <p class="paper-quote">{current.reason}</p>}
      {current && !editing ? (
        <div class="decision-saved">
          <button onClick={review}>
            <Check />
            {home ? "最初的判断" : "本章判断"} · {current.choice}
          </button>
          <button onClick={() => edit(true)}>修改</button>
        </div>
      ) : (
        <div class="judgement-options" role="group" aria-label={home ? "第一次判断" : "这次的判断"}>
          {decisions.map((label) => (
            <button
              key={label}
              aria-pressed={label === current?.choice}
              onClick={() => {
                save(label, current?.reason)
                edit(true)
              }}
            >
              {label === current?.choice && <Check />}
              {label}
            </button>
          ))}
        </div>
      )}
      {current && editing && (
        <div class="decision-note">
          <div>
            <input
              maxLength={180}
              value={current.reason}
              type="text"
              aria-label="判断理由"
              placeholder="写一句理由（选填）"
              onInput={(e) => save(current.choice, e.currentTarget.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.isComposing) edit(false)
              }}
            />
            <button onClick={() => edit(false)}>完成</button>
          </div>
          <small role="status">
            {temporary
              ? "记录只在当前页面有效，请及时导出手记。"
              : "选择和理由自动记在此浏览器，可在「手记」里回看。"}
          </small>
        </div>
      )}
      {preface && current && !editing && !temporary && (
        <small>已记在此浏览器里，读到第十章时可以对照。</small>
      )}
      {!home && log.length > 0 && (
        <button class="review-link" onClick={review}>
          对照之前的判断 <ChevronRight />
        </button>
      )}
    </div>
  )
}

// The home choice and the "piece of paper" in the preface are one record.
// Chapter ten only looks back, it never overwrites a reader's first impression.
export function PaperNote({
  log,
  onChange,
  review,
  preface,
  temporary,
}: Choices & { review: () => void; preface: boolean; temporary: boolean }) {
  const first = log.find((d) => d.stage === "home")
  if (!first && !preface) return null
  return (
    <aside class="decision-card paper-note" aria-label="读书前的判断">
      <span class="reader-kicker">
        <NotebookPen />
        {preface ? "把这张纸留在手记里" : "翻回读书前的那张纸"}
      </span>
      {!preface && first?.reason && <p class="paper-quote">{first.reason}</p>}
      {preface ? (
        <>
          {!first && (
            <p>一年赚 15 万元，开价 80 万元，你接吗？可以先留个答案，第十章再回来对照。</p>
          )}
          <DecisionCard
            stage="home"
            log={log}
            onChange={onChange}
            review={review}
            preface
            temporary={temporary}
          />
        </>
      ) : (
        <>
          <p>当时你选了「{first!.choice}」。现在，哪一笔账最影响你的判断？</p>
          <button class="review-link" onClick={review}>
            对照历次判断 <ChevronRight />
          </button>
        </>
      )}
    </aside>
  )
}

function download(log: Decision[], marks: Spot[]) {
  const url = URL.createObjectURL(
    new Blob([journalText(ordered(log), marks)], { type: "text/plain;charset=utf-8" }),
  )
  const a = document.createElement("a")
  a.dataset.routerIgnore = ""
  a.href = url
  a.download = "青禾茶铺-阅读手记.txt"
  ;(document.querySelector("dialog[open]") ?? document.body).append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}

type JournalProps = Choices & {
  marks: Spot[]
  setMarks: (marks: Spot[]) => void
  last: Spot | null
  clearLast: () => void
  close: () => void
  currentPage?: string
}
export function Journal({
  log,
  onChange,
  marks,
  setMarks,
  last,
  clearLast,
  close,
  currentPage,
}: JournalProps) {
  const [ask, confirm] = useState(false)
  const sorted = ordered(log)
  const first = sorted[0],
    latest = sorted.at(-1)
  const hasNotes = marks.length > 0 || log.length > 0
  return (
    <div class="journal">
      <p class="reader-hint">保存在当前浏览器，换设备或清除网站数据前请先导出。</p>
      {last && (
        <div class="last-position">
          <a href={spotUrl(last)} onClick={close}>
            <small>上次读到 · {last.progress}%</small>
            <strong>
              {findChapter(last.chapter)?.name} · {last.section}
            </strong>
          </a>
          <button title="清除阅读位置" aria-label="清除阅读位置" onClick={clearLast}>
            <XIcon />
          </button>
        </div>
      )}
      <h3>80 万元，你接吗？</h3>
      {first && latest && first !== latest && (
        <p class="journey-compare">
          <strong>{first.choice}</strong> <span>→</span> <strong>{latest.choice}</strong>
          <small>
            {first.choice === latest.choice
              ? "选择相同，理由有变化吗？"
              : "哪一条新证据改变了你的想法？"}
          </small>
        </p>
      )}
      <ol class="journal-steps">
        {stages.map((stage) => {
          const item = log.find((d) => d.stage === stage)
          const url = stage === "home" ? "/#decision-slot" : "/" + stage + "#decision-slot"
          return (
            <li class={item ? "recorded" : ""} key={stage}>
              <a href={url} onClick={close}>
                <small>
                  {stageTitle(stage)}
                  {item ? "　" + item.date : ""}
                </small>
                {item ? (
                  <>
                    <strong>{item.choice}</strong>
                    {item.reason && <p>{item.reason}</p>}
                  </>
                ) : (
                  <span>{currentPage === stage ? "在本页留下选择" : "去记下判断"} →</span>
                )}
              </a>
            </li>
          )
        })}
      </ol>
      <h3>
        我的书签 <small>{marks.length}</small>
      </h3>
      {!marks.length ? (
        <p class="reader-hint">读到想回看的地方，点顶部的书签图标。</p>
      ) : (
        <ul class="reader-marks">
          {marks.map((spot) => (
            <li key={spot.chapter + ":" + spot.anchor}>
              <a href={spotUrl(spot)} onClick={close}>
                <Bookmark />
                <span>
                  <strong>
                    {findChapter(spot.chapter)?.name} · {spot.section}
                  </strong>
                  <small>{spot.quote}</small>
                </span>
              </a>
              <button
                aria-label={"移除书签 · " + spot.section}
                onClick={() => setMarks(marks.filter((m) => !sameSpot(m, spot)))}
              >
                <Trash2 />
              </button>
            </li>
          ))}
        </ul>
      )}
      {hasNotes && (
        <div class="journal-actions">
          <button class="reader-action" onClick={() => download(log, marks)}>
            <ArrowDownToLine /> 导出手记
          </button>
          {!ask ? (
            <button onClick={() => confirm(true)}>清空手记</button>
          ) : (
            <div class="confirm-clear">
              <span>清空判断和书签后无法恢复。毕业作业会保留。</span>
              <button onClick={() => confirm(false)}>取消</button>
              <button
                onClick={() => {
                  setMarks([])
                  onChange([])
                  confirm(false)
                }}
              >
                确认清空
              </button>
            </div>
          )}
        </div>
      )}
      <a class="graduate-link" href="/practice/#memo" data-router-ignore="">
        打开毕业作业与草稿 <ChevronRight />
      </a>
    </div>
  )
}
function XIcon() {
  return <span aria-hidden="true">×</span>
}
