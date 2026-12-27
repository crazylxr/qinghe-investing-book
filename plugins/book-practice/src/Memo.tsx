import { useState } from "preact/hooks"
import { Icon, Reading } from "./common"
import {
  actions,
  amount,
  audit,
  emptyDraft,
  markdown,
  firstQuestions,
  furtherQuestions,
  reports,
  summary,
  type CaseId,
  type CashField,
  type Draft,
  type Summary,
} from "./research"

const prefix = "qinghe-research-v1-"
const cases: CaseId[] = ["guming", "starbucks", "custom"]
function freshDraft(): Draft {
  const date = new Date()
  return {
    ...emptyDraft,
    date: new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10),
  }
}
function loadDrafts() {
  const drafts = { guming: freshDraft(), starbucks: freshDraft(), custom: freshDraft() }
  let id: CaseId = "guming"
  let resumeStep = 0
  try {
    const recent = localStorage.getItem(prefix + "selected")
    for (const key of cases) {
      if (key === recent) id = key
      const saved = localStorage.getItem(prefix + key)
      if (!saved) continue
      let item
      try {
        item = JSON.parse(saved)
      } catch {
        continue
      }
      if (key === recent && (item?.step === 1 || item?.step === 2)) resumeStep = item.step
      for (const field of Object.keys(emptyDraft) as (keyof Draft)[]) {
        if (typeof item?.[field] === "string") drafts[key][field] = item[field]
      }
    }
    return { drafts, id, available: true, resumeStep }
  } catch {
    return { drafts, id, available: false, resumeStep }
  }
}

type Editor = {
  id: CaseId
  draft: Draft
  set: (key: keyof Draft, value: string) => void
  m: Summary
}
const textFields = [
  ["company", "公司名称", "公司或证券名称"],
  ["period", "报告期", "如 2025 财年"],
  ["unit", "币种与单位", "如人民币百万元"],
  ["source", "报告链接与页码", "粘贴原始链接或注明报告名称和页码"],
] as const
const labels = { net: "经营活动现金流量净额", equipment: "购置物业、厂房和设备支出" }

function ReportExtract({ id }: { id: keyof typeof reports }) {
  const report = reports[id]
  return (
    <details class="report-extract">
      <summary>对照年报中的两行数字</summary>
      <table>
        <caption>
          {report.company} · {report.unit}
        </caption>
        <thead>
          <tr>
            <th scope="col">项目</th>
            <th scope="col">{report.period}</th>
            <th scope="col">{report.prior}</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">经营现金净额</th>
            <td>{amount(report.values.net)}</td>
            <td>{amount(report.values.priorNet)}</td>
          </tr>
          <tr>
            <th scope="row">购置支出</th>
            <td>({amount(report.values.equipment)})</td>
            <td>({amount(report.values.priorEquipment)})</td>
          </tr>
        </tbody>
      </table>
      <p>按年报原单位列示，行名已简写。照着本期这一列填一遍，再核对差额。</p>
    </details>
  )
}
function CashEntry({ id, draft, set, m }: Editor) {
  const [show, check] = useState(false)
  const report = id === "custom" ? null : reports[id]
  const errors = audit(id, draft)
  const problems = Object.keys(errors) as CashField[]
  const missing = problems.filter((k) => !draft[k].trim()).length
  function verify() {
    check(true)
    const first = problems[0]
    if (!first) return
    const field = document.getElementById("cash-" + first)
    const fold = field?.closest("details")
    if (fold) fold.open = true
    requestAnimationFrame(() => {
      field?.focus({ preventScroll: true })
      field?.scrollIntoView({ block: "center", behavior: "instant" })
    })
  }
  const cashField = (key: CashField, label: string, previous = false) => (
    <label class="field">
      {label}
      <input
        type="text"
        inputMode="decimal"
        placeholder="按原表单位填写"
        autoComplete="off"
        aria-label={(previous ? "上年" : "本期") + label}
        value={draft[key]}
        id={"cash-" + key}
        aria-invalid={show && !!errors[key]}
        aria-describedby={show && errors[key] ? "error-" + key : undefined}
        onInput={(e) => set(key, e.currentTarget.value)}
      />
      {show && errors[key] && (
        <small class="error" id={"error-" + key}>
          {errors[key]}
        </small>
      )}
    </label>
  )
  const period = (previous: boolean) => (
    <>
      <div class="fields">
        {cashField(previous ? "priorNet" : "net", labels.net, previous)}
        {cashField(previous ? "priorEquipment" : "equipment", labels.equipment, previous)}
      </div>
      <p class="remainder">
        {(previous ? m.prior : m.cash).remainder === null ? (
          "填完两行数字后，这里会显示差额。"
        ) : (
          <>
            两项相减{" "}
            <b>
              {amount((previous ? m.prior : m.cash).remainder)} {m.unit}
            </b>
          </>
        )}
      </p>
    </>
  )
  return (
    <>
      {report ? (
        <div class="report">
          <div class="row">
            <div>
              <b>
                {report.company} · {report.period}
              </b>
              <small>合并报表 · {report.unit}</small>
              <small>{report.page}</small>
            </div>
            <a
              class="secondary"
              target="_blank"
              rel="noopener noreferrer"
              href={report.source + (id === "guming" ? "#page=131" : "")}
            >
              打开{report.company}年报 <Icon name="external" />
            </a>
          </div>
          <details>
            <summary>需要提示？查看原表位置</summary>
            <p>{report.location}</p>
          </details>
        </div>
      ) : (
        <>
          <p class="help">
            请选择一家有合并现金流量表的普通经营企业。自选公司只保存一份，请在换公司前下载备忘录。
          </p>
          <div class="fields">
            {textFields.map(([key, label, hint]) => (
              <label class="field" key={key}>
                {label}
                <input
                  aria-label={label}
                  value={draft[key]}
                  placeholder={hint}
                  onInput={(e) => set(key, e.currentTarget.value)}
                />
              </label>
            ))}
          </div>
        </>
      )}
      <h3>在年报里找两行数</h3>
      <p class="help">
        先看{report ? report.period : "本期"}
        这一列。经营现金保留正负号，支出可以抄原表括号数，也可以填正数，只扣一次。
      </p>
      {id !== "custom" && <ReportExtract id={id} />}
      {period(false)}
      <details class="prior">
        <summary>
          再比一年 <small>{report?.prior || "上年"} · 选填</small>
        </summary>
        {period(true)}
        {m.diff !== null && (
          <p class="help">
            本期减去上年，差额为 {amount(m.diff)} {m.unit}。
          </p>
        )}
      </details>
      <div class="verify">
        <button type="button" class="secondary" onClick={verify}>
          <Icon name="check" />
          {report ? "核对取数" : "检查格式"}
        </button>
        <div role="status">
          {show &&
            (m.checked
              ? report
                ? "已与指定年报核对一致。"
                : "数字格式通过。请自行核对原表和单位。"
              : missing
                ? "还有" + ["", "一", "两", "三", "四"][missing] + "行没填，请补上标记的数字。"
                : "请核对标记的数字、单位和年份。")}
        </div>
      </div>
      {show && report && (
        <details class="answer">
          <summary>对照原表与计算过程</summary>
          <p>
            {report.period}的经营现金净额为 {amount(report.values.net)}，扣除购置支出{" "}
            {amount(report.values.equipment)}，剩下{" "}
            {amount(report.values.net - report.values.equipment)} {report.unit}。上年两行相减为{" "}
            {amount(report.values.priorNet - report.values.priorEquipment)} {report.unit}。
          </p>
          <p>
            再找一项可能影响判断的支出。
            {id === "guming"
              ? "例如，租赁付款的本金记在筹资活动里，刚才的两行还没扣掉它。"
              : "例如，存货变动已影响经营现金，不要把它再扣一次。"}
          </p>
        </details>
      )}
      <p class="insight">
        只看这两行，还不能确定有多少钱能分给股东。设备支出里有多少是维持现有生意必需的？如果找不到拆分，把这条疑问记进下一步。
      </p>
    </>
  )
}
function Judgement({ draft, set, m }: Editor) {
  const [expanded, expand] = useState(!m.compact)
  const question = ([field, title, hint]: (typeof firstQuestions)[number]) => (
    <label class="field writing" key={field}>
      {title}
      {field === "action" ? (
        <select
          aria-label={title}
          value={draft.action}
          onChange={(e) => set(field, e.currentTarget.value)}
        >
          <option value="">选择你的判断</option>
          {actions.map((a) => (
            <option value={a} key={a}>
              {a}
            </option>
          ))}
        </select>
      ) : (
        <textarea
          aria-label={title}
          rows={field === "valuation" ? 4 : 3}
          value={draft[field]}
          placeholder={hint}
          onInput={(e) => set(field, e.currentTarget.value)}
        />
      )}
    </label>
  )
  return (
    <>
      <h2>先用三句话写下判断</h2>
      <p class="insight">
        {m.cash.remainder === null ? (
          "现金数据还没核对，可以先记疑点。"
        ) : (
          <>
            {m.company} · {m.period}，经营现金扣除购置支出后为 {amount(m.cash.remainder)} {m.unit}。
            {m.checked ? "这些钱还有哪些用途？" : "取数尚待核对，可先记下疑点。"}
          </>
        )}
      </p>
      {firstQuestions.map(question)}
      <details
        class="extra-questions"
        open={expanded}
        onToggle={(e) => expand(e.currentTarget.open)}
      >
        <summary>
          完整分析 <small>再写六项 · 选填</small>
        </summary>
        {furtherQuestions.map(question)}
      </details>
      <p class="help">
        {m.compact
          ? "写完三个问题就可以导出简版。填写更多分析后，会自动切换到完整版。"
          : "你填写的完整分析会一起出现在备忘录里。"}
      </p>
    </>
  )
}

function download(m: Summary) {
  const url = URL.createObjectURL(new Blob([markdown(m)], { type: "text/markdown;charset=utf-8" }))
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = m.company.slice(0, 60).replace(/[\\/:*?"<>|]/g, "_") + "-投资备忘录.md"
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}

function Preview({ m, resume }: { m: Summary; resume: () => void }) {
  const [message, announce] = useState("")
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(markdown(m))
      announce("已复制整份备忘录。")
    } catch {
      announce("浏览器未允许复制。可以选择正文复制，或下载 Markdown。")
    }
  }
  return (
    <>
      <div class="preview-actions">
        {!m.complete && (
          <button class="primary" onClick={resume}>
            <Icon name="edit" />
            继续补充
          </button>
        )}
        <button class={m.complete ? "primary" : "secondary"} onClick={() => window.print()}>
          <Icon name="print" />
          打印 / 存为 PDF
        </button>
        <button class="secondary" onClick={copy}>
          <Icon name="copy" />
          复制全文
        </button>
        <button class="text-button" onClick={() => download(m)}>
          <Icon name="download" />
          下载 Markdown
        </button>
        {message && <small role="status">{message}</small>}
      </div>
      <article class="memo-preview">
        <h2>{m.title}</h2>
        {m.paragraphs.map(([label, body]) => (
          <section key={label}>
            <h3>{label}</h3>
            <p>{body}</p>
          </section>
        ))}
        <small>个人学习记录，仅供复盘。</small>
      </article>
    </>
  )
}

export function Memo() {
  const [state, write] = useState(loadDrafts)
  const { id, drafts, available } = state
  const [step, select] = useState(state.resumeStep)
  const [confirm, ask] = useState(false)
  const [failedClear, setFailedClear] = useState(false)
  const draft = drafts[id]
  const m = summary(id, draft)
  const count = m.checklist.filter(([, ok]) => ok).length
  function change(next: CaseId, value?: Draft, clear = false, nextStep = step) {
    let ok = true
    try {
      if (clear) localStorage.removeItem(prefix + next)
      else if (value)
        localStorage.setItem(prefix + next, JSON.stringify({ ...value, step: nextStep }))
      localStorage.setItem(prefix + "selected", next)
    } catch {
      ok = false
    }
    if (clear) setFailedClear(!ok)
    write({
      id: next,
      resumeStep: nextStep,
      drafts: value ? { ...drafts, [next]: value } : drafts,
      available: ok && (available || !!value),
    })
  }
  const set = (key: keyof Draft, v: string) => change(id, { ...draft, [key]: v })
  const editor = { id, draft, m, set }
  const go = (i: number, clearing = false) => {
    // Do not recreate the draft just cleared, or save an untouched sheet as work.
    if (!clearing && Object.entries(draft).some(([k, v]) => k !== "date" && v.trim()))
      change(id, draft, false, i)
    ask(false)
    select(i)
    requestAnimationFrame(() => {
      const element = document.querySelector<HTMLElement>(".stepnav")
      element?.scrollIntoView({ block: "start" })
      element?.querySelector<HTMLElement>("[aria-current]")?.focus({ preventScroll: true })
    })
  }
  return (
    <>
      <div class="memo-layout">
        <section class="panel workbook">
          {!available && (
            <p class="insight error" role="alert">
              本机存储不可用。刷新或关闭后可能丢失修改，请在预览时下载备忘录。
            </p>
          )}
          <nav class="stepnav" aria-label="作业步骤">
            {["查年报", "写判断", "看备忘录"].map((label, i) => (
              <button
                key={label}
                aria-current={i === step ? "step" : undefined}
                onClick={() => go(i)}
              >
                <span>{i + 1}</span>
                {label}
              </button>
            ))}
          </nav>
          {step === 0 ? (
            <>
              <h2>选一家你愿意研究的公司</h2>
              <div class="presets">
                {cases.map((key) => (
                  <button
                    key={key}
                    aria-pressed={key === id}
                    onClick={() => {
                      ask(false)
                      change(key)
                    }}
                  >
                    {key === "custom" ? "自选公司" : reports[key].company}
                  </button>
                ))}
              </div>
              <CashEntry key={id} {...editor} />
            </>
          ) : step === 1 ? (
            <Judgement {...editor} />
          ) : (
            <Preview m={m} resume={() => go(m.checklist.find(([, ok]) => !ok)?.[2] ?? 1)} />
          )}
          <div class="actions">
            {step > 0 && (
              <button class="text-button" onClick={() => go(step - 1)}>
                上一步
              </button>
            )}
            {step < 2 && (
              <button class="primary" onClick={() => go(step + 1)}>
                {step === 0 ? "写下判断" : "预览备忘录"} <Icon name="arrow" />
              </button>
            )}
          </div>
        </section>
        <aside class="panel checklist">
          <div class="row">
            <h2>{m.compact ? "简版" : "完整版"}进度</h2>
            <b>
              {count} / {m.checklist.length}
            </b>
          </div>
          <progress max={m.checklist.length} value={count} aria-label="已完成项数" />
          <label class="field">
            研究日期
            <input
              type="date"
              value={draft.date}
              onInput={(e) => set("date", e.currentTarget.value)}
            />
          </label>
          <ul>
            {m.checklist.map(([label, ok, destination]) => (
              <li key={label}>
                <button
                  onClick={() => go(destination)}
                  aria-label={label + (ok ? "，已填写" : "，待完成")}
                >
                  <span class={ok ? "checked" : ""}>{ok && <Icon name="check" />}</span>
                  {label}
                </button>
              </li>
            ))}
          </ul>
          <small>
            {m.complete ? "各项已填，可导出复盘。" : "没填完也能导出草稿。"}
            这里只检查完整性和指定年报数字，判断由你自己做。
          </small>
          <div class="divider" />
          <small class={available ? "" : "error"} role="status">
            {available
              ? "按公司自动保存在当前浏览器，不上传。清除站点数据或换设备后无法恢复，请及时下载。"
              : "目前只在本页保留输入。请在预览时下载备忘录。"}
          </small>
          {!confirm ? (
            <button class="text-button clear" onClick={() => ask(true)}>
              <Icon name="trash" />
              清除本份草稿
            </button>
          ) : (
            <div class="confirmation">
              <p>清除{m.company}的草稿？此操作无法撤销。</p>
              <button class="secondary" onClick={() => ask(false)}>
                取消
              </button>
              <button
                class="text-button clear"
                onClick={() => {
                  change(id, freshDraft(), true, 0)
                  go(0, true)
                }}
              >
                确认清除
              </button>
            </div>
          )}
          {failedClear && (
            <small role="alert" class="error">
              本地清除未能确认。请检查浏览器的站点数据。
            </small>
          )}
        </aside>
      </div>
      <Reading
        links={[
          ["chapter-11", "第 11 章 · 复核"],
          ["appendix-e", "附录 E · 备忘录模板"],
        ]}
      />
    </>
  )
}
