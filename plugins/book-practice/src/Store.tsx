import { useState } from "preact/hooks"
import { fmt, signed, Ledger, Parameters, Reading, Results, Slider } from "./common"
import { baseShop, simulateShop, type Shop } from "./shop"

const base = simulateShop(baseShop)
const presets: [string, Partial<Shop>][] = [
  ["原店经营", {}],
  ["订单少一成", { orders: 7.2 }],
  ["月租涨五千", { rent: 2 }],
]

function CashChart({ account: a }: { account: ReturnType<typeof simulateShop> }) {
  const levels = [0, a.net, a.net + a.depreciation, a.operatingCash, a.afterInvestment, 0]
  const labels = ["净利润", "加回折旧", "新增周转金", "设备支出", "剩余现金"]
  const top = Math.max(...levels),
    bottom = Math.min(...levels)
  const y = (v: number) => 34 + ((top - v) / (top - bottom)) * 120
  return (
    <svg
      class="cashchart"
      role="img"
      viewBox="0 0 510 215"
      aria-label={
        "从净利润 " +
        fmt(a.net) +
        " 万元，加回折旧 3，扣除新增周转金 " +
        fmt(a.workingTotal) +
        " 和设备支出 " +
        fmt(a.capex) +
        "，剩下 " +
        fmt(a.afterInvestment) +
        " 万元"
      }
    >
      <path d={"M4 " + y(0) + "H506"} stroke="#c8cdc1" fill="none" />
      {labels.map((label, i) => {
        const last = i === 4
        const to = last ? levels[i] : levels[i + 1]
        const from = last ? 0 : levels[i]
        const change = to - from
        const x = i * 102 + 51
        const high = Math.min(y(from), y(to))
        const low = Math.max(y(from), y(to))
        const fill =
          change < 0 ? (last || i === 0 ? "#a64f35" : "#cf884c") : i === 1 ? "#74a696" : "#246352"
        return (
          <g key={label}>
            {!last && (
              <path
                d={"M" + (x + 29) + " " + y(to) + "h44"}
                stroke="#829386"
                strokeDasharray="3 3"
              />
            )}
            <rect
              x={x - 29}
              y={high}
              width="58"
              height={Math.max(low - high, 1)}
              rx="3"
              fill={fill}
            />
            <text
              x={x}
              y={change < 0 ? low + 18 : high - 10}
              fontSize="15"
              fontWeight="600"
              fill={change < 0 ? "#904322" : "#225849"}
              textAnchor="middle"
            >
              {i > 0 && !last ? signed(change) : fmt(change)}
            </text>
            <text x={x} y="205" textAnchor="middle" fontSize="14" fill="#445c53">
              {label}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

export function Store() {
  const [input, update] = useState<Shop>({ ...baseShop })
  const a = simulateShop(input)
  const field = (
    key: Exclude<keyof Shop, "expand">,
    label: string,
    unit: string,
    min: number,
    max: number,
    step: number,
  ) => (
    <Slider
      label={label}
      unit={unit}
      min={min}
      max={max}
      step={step}
      value={input[key]}
      set={(v) => update({ ...input, [key]: v })}
    />
  )
  const change = a.afterInvestment - base.afterInvestment
  const margin = input.price - input.cost
  const sameBase = (except?: keyof Shop) =>
    (Object.keys(baseShop) as (keyof Shop)[]).every((k) => k === except || input[k] === baseShop[k])
  const comparison =
    Math.abs(change) < 0.005
      ? "与原店经营持平"
      : (change > 0 ? "比原店多留 " : "比原店少留 ") + fmt(Math.abs(change)) + " 万元"
  const note =
    a.afterInvestment < 0
      ? "资金缺口 " + fmt(-a.afterInvestment) + " 万元，需另查期初现金或融资。"
      : sameBase()
        ? "老板说赚 15 万元。算上店长工资、折旧和税等，净利润为 " +
          fmt(a.net) +
          " 万元，更新设备和补充周转金后还剩 " +
          fmt(a.owner) +
          " 万元。"
        : sameBase("orders") && input.orders === 7.2
          ? "一年少卖 8,000 单，房租和人工照付。留下的现金从 " +
            fmt(base.afterInvestment) +
            " 万元降到 " +
            fmt(a.afterInvestment) +
            " 万元。"
          : sameBase("rent") && input.rent === 2
            ? "每月多付 5,000 元房租，全年多付 6 万元。算上所得税的变化，" + comparison + "。"
            : comparison +
              "。每单扣除原料和包装后" +
              (margin >= 0 ? "剩 " : "亏 ") +
              fmt(Math.abs(margin)) +
              " 元。"
  return (
    <>
      <div class="workspace">
        <Parameters title="经营条件" reset={() => update({ ...baseShop })}>
          <div class="presets">
            {presets.map(([name, changes]) => {
              const values = { ...baseShop, ...changes }
              return (
                <button
                  key={name}
                  aria-pressed={Object.entries(values).every(
                    ([k, v]) => input[k as keyof Shop] === v,
                  )}
                  onClick={() => update(values)}
                >
                  {name}
                </button>
              )
            })}
          </div>
          {field("orders", "年订单量", "万单", 0, 16, 0.1)}
          {field("price", "平均每单收入", "元", 5, 35, 0.1)}
          {field("cost", "每单原料与包装", "元", 0, 15, 0.01)}
          {field("rent", "每月租金", "万元", 0, 5, 0.01)}
          <label class="switch">
            <span>
              筹备新店<small>多备 3 万元周转金，再买 7 万元设备</small>
            </span>
            <input
              type="checkbox"
              checked={input.expand}
              onChange={(e) => update({ ...input, expand: e.currentTarget.checked })}
            />
          </label>
          <details>
            <summary>其他费用与维持投入</summary>
            {field("overhead", "年人工及其他现金费用", "万元", 0, 90, 0.1)}
            {field("working", "老店新增周转金", "万元", 0, 10, 0.1)}
            {field("upkeep", "老店设备更新", "万元", 0, 12, 0.1)}
          </details>
        </Parameters>
        <Results
          name="年度经营结果"
          metrics={[
            ["年营业收入", fmt(a.revenue), "万元"],
            ["年净利润", fmt(a.net), "万元"],
            ["投入后现金", fmt(a.afterInvestment), "万元"],
          ]}
          note={note}
        />
        <section class="panel analysis">
          <div class="row">
            <h2>利润怎么变成现金？</h2>
            <small>全年 · 万元</small>
          </div>
          <CashChart account={a} />
          <p class="cash-steps">
            净利润 {fmt(a.net)} ＋ 折旧 {fmt(a.depreciation)} − 新增周转金 {fmt(a.workingTotal)} −
            设备支出 {fmt(a.capex)} ＝ <strong>{fmt(a.afterInvestment)} 万元</strong>
          </p>
          <p class="insight">
            {input.expand ? (
              <>
                只维持这家店，一年{a.owner < 0 ? "还缺" : "能留下"}{" "}
                <b>{fmt(Math.abs(a.owner))} 万元</b>。筹备新店还要拿出 10
                万元，今年的净利润不变，现金却少了。
              </>
            ) : (
              <>
                付完利息和税，再把折旧加回来，扣掉周转金和设备更新，这家店一年
                {a.owner < 0 ? "还缺" : "能留下"} <b>{fmt(Math.abs(a.owner))} 万元</b>
                。试试打开“筹备新店”。
              </>
            )}
          </p>
          <p class="breakeven">
            {a.breakEvenRevenue === null ? (
              "每单收入已无法覆盖原料和包装，多卖也无法摊平固定成本。"
            ) : (
              <>
                营业利润保本线 <b>{fmt(a.breakEvenRevenue, 1)} 万元</b>，当前收入
                {a.revenue >= a.breakEvenRevenue ? "高出" : "还差"}{" "}
                {fmt(Math.abs(a.revenue - a.breakEvenRevenue), 1)} 万元。
              </>
            )}
          </p>
        </section>
      </div>
      <details class="account panel">
        <summary>
          对一遍账 <span>收入、费用与现金明细</span>
        </summary>
        <div class="columns">
          <Ledger
            title="利润表试算 · 万元"
            rows={[
              ["年营业收入", a.revenue],
              ["原料和包装", -a.materials],
              ["全年房租", -a.rentYear],
              ["人工等现金费用", -input.overhead],
              ["折旧摊销", -a.depreciation],
              ["营业利润", a.operatingProfit],
              ["利息", -a.interest],
              ["所得税", -a.tax],
              ["正常化净利润", a.net],
            ]}
          />
          <Ledger
            title="现金流试算 · 万元"
            rows={[
              ["正常化净利润", a.net],
              ["加回折旧摊销", a.depreciation],
              ["维持经营新增周转金", -input.working],
              ["新店预备周转金", input.expand ? -3 : 0],
              ["经营现金流估计", a.operatingCash],
              ["老店设备更新", -input.upkeep],
              ["新店设备", input.expand ? -7 : 0],
              ["投入后现金", a.afterInvestment],
            ]}
          />
        </div>
        <p>
          第 1 章的情景 A 用 8 万单 × 15 元拆解 120 万元。为单独试算房租，假设原来的 63
          万元现金费用中，年租为 18 万元，其余 45 万元含店长工资。这两项拆分仅供练习。
        </p>
        <p>
          原料随订单变化。假设产能足够，人工等固定费用不随订单自动变化。营业利润保本线等于固定成本除以贡献毛利率，未计利息和税。利息每年
          0.6 万元，正的税前利润按 20% 计税，亏损时暂不计抵税收益。
        </p>
        <p>
          折旧固定 3
          万元，设备投入按当年付款，债务余额不变。投入后的现金为当年估计值，尚未计入融资，不能当作年末银行余额。正文的
          9.1、7.1 和 −2.9 万元均保留一位小数。
        </p>
      </details>
      <Reading
        links={[
          ["chapter-01", "第 1 章 · 利润"],
          ["chapter-02", "第 2 章 · 现金"],
        ]}
        next={["valuation", "下一步，给青禾估值"]}
      />
    </>
  )
}
