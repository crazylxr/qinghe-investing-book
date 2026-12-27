// Public filings only. Never infer missing fields or treat blanks as zero.
export const reports = {
  guming: {
    company: "古茗控股",
    period: "2024 年",
    prior: "2023 年",
    unit: "人民币千元",
    source: "https://www1.hkexnews.hk/listedco/listconews/sehk/2025/0429/2025042901723_c.pdf",
    page: "综合现金流量表，第 130–131 页",
    location: "PDF 第 131、132 页，查找“經營活動產生的現金流量淨額”和“購買物業、廠房及設備項目”。",
    values: { net: 1320566, equipment: 449095, priorNet: 1573306, priorEquipment: 398845 },
  },
  starbucks: {
    company: "星巴克",
    period: "2025 财年",
    prior: "2024 财年",
    unit: "百万美元",
    source: "https://www.sec.gov/Archives/edgar/data/829224/000082922425000114/sbux-20250928.htm",
    page: "合并现金流量表，第 46 页",
    location:
      "查找 Net cash provided by operating activities 和 Additions to property, plant and equipment。注意财年截至 2025 年 9 月 28 日。",
    values: { net: 4747.5, equipment: 2305.5, priorNet: 6095.6, priorEquipment: 2777.5 },
  },
}
export const emptyDraft = {
  company: "",
  period: "",
  unit: "",
  source: "",
  net: "",
  equipment: "",
  priorNet: "",
  priorEquipment: "",
  business: "",
  evidence: "",
  meaning: "",
  risk: "",
  valuation: "",
  action: "",
  reason: "",
  condition: "",
  review: "",
  date: "",
}
export type Draft = typeof emptyDraft
export type CaseId = keyof typeof reports | "custom"
export type CashField = keyof (typeof reports)["guming"]["values"]

function parseAmount(raw: string) {
  const value = raw.normalize("NFKC").trim().replace(/−/g, "-")
  const negative = value.startsWith("(") && value.endsWith(")")
  // A PDF copy may use non-breaking spaces for thousands. Accept a single
  // consistent grouping style, never collapse arbitrary whitespace between numbers.
  const rawDigits = negative ? value.slice(1, -1).trim() : value.replace(/^[+-]/, "")
  const digits = /^\d{1,3}(?: \d{3})+(?:\.\d{1,6})?$/.test(rawDigits)
    ? rawDigits.replaceAll(" ", "")
    : rawDigits
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,6})?$/.test(digits)) return null
  const n = Number(digits.replaceAll(",", ""))
  if (n > 1e14) return null
  return negative || value.startsWith("-") ? -n : n
}
export function calculateCash(rawNet: string, rawEquipment: string) {
  const net = parseAmount(rawNet)
  const spend = parseAmount(rawEquipment)
  const equipment = spend === null ? null : Math.abs(spend)
  const remainder = net === null || equipment === null ? null : net - equipment
  return { net, equipment, remainder }
}
export function audit(id: CaseId, draft: Draft) {
  const errors: Partial<Record<CashField, string>> = {}
  const current = calculateCash(draft.net, draft.equipment)
  const prior = calculateCash(draft.priorNet, draft.priorEquipment)
  const report = id === "custom" ? null : reports[id]
  const both = !!(draft.priorNet.trim() || draft.priorEquipment.trim())
  const check = (key: CashField, n: number | null, other: CashField) => {
    if (n === null)
      errors[key] = draft[key].trim()
        ? "请按报表单位填写数字，最多 6 位小数。"
        : "请补上这一行，空白不等于零。"
    else if (report && n !== report.values[key]) {
      if (id === "guming" && key === "net" && n === 1566391)
        errors[key] = "你可能选中了扣税前的小计，再看看已付所得税下面一行。"
      else if (n === report.values[other]) errors[key] = "请核对年份，本期和上年可能选反了。"
      else errors[key] = "和原表不一致。请检查行名、年份和单位。"
    }
  }
  check("net", current.net, "priorNet")
  check("equipment", current.equipment, "priorEquipment")
  if (both) {
    check("priorNet", prior.net, "net")
    check("priorEquipment", prior.equipment, "equipment")
  }
  return errors
}

export const questions = [
  ["business", "这家公司靠什么赚钱？", "谁付钱？公司提供什么？收入来自直营、供货还是服务？"],
  ["evidence", "最有力的证据", "写下能核对的事实，注明报告日期和页码。"],
  [
    "meaning",
    "利润和现金之间，还差什么？",
    "经营现金扣除设备支出后，还要查哪些周转、偿债或租赁承诺？",
  ],
  ["risk", "最强的反证", "什么事实和你的主张冲突？怎样判断这个优势能持续？"],
  [
    "valuation",
    "估值、报价与假设",
    "说明估值区间、币种、同日报价和关键假设。不能估时，写清缺哪条证据。",
  ],
  ["action", "当前判断", ""],
  ["reason", "为什么这样决定？", "哪条证据最影响你的判断？还有什么让你不放心？"],
  ["condition", "什么情况会让你改变决定？", "写一个可观察的指标、期限和对应行动。"],
  ["review", "下次复核", "写下日期或触发事件，以及要查的资料。"],
] as const
const core = new Set(["business", "evidence", "condition"])
export const firstQuestions = questions.filter(([key]) => core.has(key))
export const furtherQuestions = questions.filter(([key]) => !core.has(key))
export const hasAnalysis = (draft: Draft) => furtherQuestions.some(([key]) => draft[key].trim())
export const actions = [
  "继续调查",
  "列入观察",
  "暂时放弃",
  "模拟买入",
  "模拟持有",
  "模拟减仓",
  "模拟卖出",
]
export const amount = (n: number | null) =>
  n === null ? "待核对" : n.toLocaleString("zh-CN", { maximumFractionDigits: 6 })
export function summary(id: CaseId, d: Draft) {
  const report = id === "custom" ? null : reports[id]
  const company = report?.company || d.company.trim() || "自选公司"
  const period = report?.period || d.period.trim() || "报告期待填"
  const unit = report?.unit || d.unit.trim() || "单位待填"
  const source = report?.source || d.source.trim()
  const logged =
    !!d.date && !!(report || [d.company, d.period, d.unit, d.source].every((x) => x.trim()))
  const checked = Object.keys(audit(id, d)).length === 0
  const compact = !hasAnalysis(d)
  const base = [
    ["报告与来源", logged, 0],
    ["两行现金数据", checked, 0],
    ["生意与证据", !!(d.business.trim() && d.evidence.trim()), 1],
  ] as const
  const checklist = compact
    ? [...base, ["改变判断的条件", !!d.condition.trim(), 1] as const]
    : ([
        ...base,
        ["现金与反证", !!(d.meaning.trim() && d.risk.trim()), 1],
        ["估值与判断", !!(d.valuation.trim() && d.action && d.reason.trim()), 1],
        ["证伪与复核", !!(d.condition.trim() && d.review.trim()), 1],
      ] as const)
  const complete = checklist.every(([, ok]) => ok)
  const cash = calculateCash(d.net, d.equipment)
  const prior = calculateCash(d.priorNet, d.priorEquipment)
  const diff =
    cash.remainder === null || prior.remainder === null ? null : cash.remainder - prior.remainder
  const money = (n: number | null, raw: string) => (n === null ? raw || "待填" : amount(n))
  const data = (label: string, row: typeof cash, net: string, expense: string) =>
    label +
    " · 经营现金净额 " +
    money(row.net, net) +
    "，购置支出 " +
    money(row.equipment, expense) +
    "，两项相减 " +
    amount(row.remainder)
  const paragraphs = [
    [
      "报告与来源",
      ["研究日 " + (d.date || "待填"), period + " · " + unit, report?.page, source || "来源待填"]
        .filter(Boolean)
        .join("\n"),
    ],
    [
      "现金流记录",
      [
        data(period, cash, d.net, d.equipment),
        d.priorNet || d.priorEquipment
          ? data(report?.prior || "上年", prior, d.priorNet, d.priorEquipment)
          : "",
        diff === null ? "" : "本期与上年相差 " + amount(diff) + " " + unit,
        !checked ? "取数待核对" : report ? "取数已与指定年报对照" : "自选公司，取数需自行核验",
        "差额只扣除了这项购置支出，不能直接当成可分给股东的钱。",
      ]
        .filter(Boolean)
        .join("\n"),
    ],
    ...(compact ? firstQuestions : questions).map(([key, label]) => [
      label,
      d[key].trim() || "待填",
    ]),
  ]
  const title =
    company +
    " · 投资备忘录" +
    (compact ? (complete ? "（简版）" : "（简版草稿）") : complete ? "" : "（草稿）")
  return {
    company,
    title,
    complete,
    compact,
    checklist,
    paragraphs,
    cash,
    prior,
    diff,
    checked,
    logged,
    unit,
    period,
  }
}
export type Summary = ReturnType<typeof summary>
export function markdown(m: Summary) {
  const escape = (s: string) =>
    s
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replace(/([\\`*_[\]#!|~])/g, "\\$1")
  const body = m.paragraphs.map(
    ([title, content]) =>
      "## " +
      title +
      "\n\n" +
      content
        .split("\n")
        .map((line) =>
          Object.values(reports).some((r) => r.source === line) ? line : escape(line),
        )
        .join("  \n"),
  )
  return ["# " + escape(m.title), ...body, "个人学习记录，仅供复盘。"].join("\n\n") + "\n"
}
