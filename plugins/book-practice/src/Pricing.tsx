import { useState } from "preact/hooks"
import { fmt, Ledger, Parameters, Reading, Results, Slider } from "./common"
import { paths, scenario, dcf, type Assumptions, type Path } from "./valuation"

const options = (Object.keys(paths) as Path[]).map((path) => ({
  path,
  title: paths[path].name,
  model: scenario(path),
  amount: dcf(scenario(path))!.value,
}))
const equal = (a: Assumptions, b: Assumptions) =>
  Object.keys(a).every((key) => a[key as keyof Assumptions] === b[key as keyof Assumptions])

function Comparison({ value, price }: { value: number; price: number }) {
  const max = Math.max(price, value, ...options.map((o) => o.amount)) * 1.04
  const rows = [
    ...options.map((o) => ({ label: o.title + "情景", v: o.amount })),
    { label: "当前试算", v: value },
  ]
  return (
    <div class="comparison">
      <div class="price-marker" style={{ left: (price / max) * 100 + "%" }}>
        <span
          style={{
            transform:
              price / max < 0.2
                ? "none"
                : price / max > 0.8
                  ? "translateX(-100%)"
                  : "translateX(-50%)",
          }}
        >
          报价 {fmt(price)}
        </span>
      </div>
      {rows.map(({ label, v }) => (
        <div class="bars" key={label}>
          <span>{label}</span>
          <div>
            <i style={{ width: (v / max) * 100 + "%" }} />
          </div>
          <b>{fmt(v)}</b>
        </div>
      ))}
    </div>
  )
}

type Calculation = NonNullable<ReturnType<typeof dcf>>
function Breakdown({ result: r, input }: { result: Calculation; input: Assumptions }) {
  return (
    <details class="panel account">
      <summary>逐年现金流与估值明细</summary>
      <p>
        以 2030 年末为估值日。青禾已发展成连锁公司，税后经营利润（NOPAT）从 604.8 万元起算，和 2024
        年单店分开估计。每笔企业自由现金流（FCFF）均按年末折现。
      </p>
      <div class="scroll" tabIndex={0} role="region" aria-label="逐年现金流，可左右滑动">
        <table class="years">
          <caption>预测期 · 万元</caption>
          <thead>
            <tr>
              {["年份", "增长率", "增量 ROIC", "税后经营利润", "年末再投资", "FCFF", "现值"].map(
                (label) => (
                  <th key={label} scope="col">
                    {label}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {r.years.map((y) => (
              <tr key={y.year}>
                <th scope="row">{y.year}</th>
                <td>{y.increase}%</td>
                <td>{y.returnRate}%</td>
                {[y.profit, y.investment, y.fcff, y.present].map((n, i) => (
                  <td key={i}>{fmt(n)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        每年先为下一年的增长留钱。2031 至 2041
        年的投入等于下一年新增利润除以下一年的增量资本回报率。2031 年的利润由已有投入带来。2042
        年起，每年留下利润的 {input.growth}% ÷ {input.roic}% ≈ {fmt(r.retention * 100, 1)}%。
      </p>
      <div class="columns">
        <Ledger
          title="把现金折到 2030 年末 · 万元"
          rows={[
            ["2043 年自由现金流", r.steadyCash],
            ["2042 年末终值", r.terminal],
            ["终值折现", r.terminalPV],
            ["加上前 12 年现金现值", r.explicit],
            ["企业价值", r.enterprise],
          ]}
        />
        <Ledger
          title="从企业到每股 · 万元，另注明者除外"
          rows={[
            ["减有息负债", -500],
            ["加超额现金", 1030.1],
            ["股权价值", r.equity],
            ["完全摊薄股数", 300, " 万股"],
            ["每股估值", r.value, " 元"],
          ]}
        />
      </div>
      <p>
        将 2043 年自由现金流除以折现率与长期增长率之差，得到 2042 年末终值，再折现 12
        年。企业价值仅加回超过 168
        万元运营储备的现金，股数采用估值日口径。模型按原始精度计算，表中金额取两位小数。
      </p>
    </details>
  )
}
function Grid({ input, set }: { input: Assumptions; set: (v: Assumptions) => void }) {
  const rates = [7.5, 8, 8.5, 9, 9.5, 10, 10.5]
  const growths = [1.5, 2, 2.5, 3, 3.5, 4]
  return (
    <details class="panel account">
      <summary>增长与折现率敏感性表</summary>
      <p>
        固定当前的{paths[input.path].name}经营路径、首年增长率 {input.first}% 和稳定期资本回报率{" "}
        {input.roic}%。每格为每股估值（元），点选一格即可应用。颜色越深，估值越高。重置后可对照附录
        C。
      </p>
      <div class="scroll" tabIndex={0} role="region" aria-label="敏感性表，可左右滑动">
        <table class="heatmap">
          <thead>
            <tr>
              <th scope="col">增长 ↓ 折现 →</th>
              {rates.map((w) => (
                <th scope="col" key={w}>
                  {w}%
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {growths.map((growth) => (
              <tr key={growth}>
                <th scope="row">{growth}%</th>
                {rates.map((wacc) => {
                  const candidate = { ...input, growth, wacc }
                  const v = dcf(candidate)?.value
                  return (
                    <td key={wacc}>
                      {v === undefined ? (
                        "—"
                      ) : (
                        <button
                          style={{ background: "rgba(47,130,104," + Math.min(0.4, v / 160) + ")" }}
                          aria-pressed={input.wacc === wacc && input.growth === growth}
                          aria-label={
                            "增长 " + growth + "%，折现率 " + wacc + "%，每股 " + fmt(v) + " 元"
                          }
                          onClick={() => set(candidate)}
                        >
                          {fmt(v)}
                        </button>
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p aria-live="polite">
        当前试算为 {input.growth}% 增长、{input.wacc}% 折现，每股 {fmt(dcf(input)!.value)}{" "}
        元。横线表示这组参数超出本练习范围。
      </p>
    </details>
  )
}

export function Pricing() {
  const [input, set] = useState(() => scenario("base"))
  const [price, quote] = useState(30)
  const [margin, reserve] = useState(20)
  const reset = () => {
    set(scenario("base"))
    quote(30)
    reserve(20)
  }
  const result = dcf(input)
  const compareRate = input.wacc === 9 ? 10 : 9
  const alternative = dcf({ ...input, wacc: compareRate })
  const quoteGap = result ? price - result.value : 0
  const field = (
    key: Exclude<keyof Assumptions, "path">,
    label: string,
    min: number,
    max: number,
  ) => (
    <Slider
      label={label}
      unit="%"
      min={min}
      max={max}
      step={0.1}
      value={input[key]}
      set={(v) => set({ ...input, [key]: v })}
    />
  )
  const lesson =
    input.wacc === input.roic
      ? "稳定期每投入一元赚到的回报刚好等于资金成本。只调长期增长率，每股估值不变，因为增长也要占用现金。"
      : input.wacc < input.roic
        ? "稳定期投资回报高于资金成本。其他条件不变时，提高长期增长率会增加价值。"
        : "稳定期投资回报低于资金成本。其他条件不变时，增长越快，留给股东的价值反而越少。"
  return (
    <>
      <div class="workspace">
        <Parameters title="估值假设" reset={reset}>
          <div class="presets">
            {options.map((o) => (
              <button
                key={o.path}
                aria-pressed={equal(o.model, input)}
                onClick={() => set(o.model)}
              >
                {o.title}
              </button>
            ))}
          </div>
          {result && alternative && (
            <div class="try-first">
              <span>
                {input.wacc === 9
                  ? "折现率越高，同一笔未来现金折到今天越少。"
                  : "只改折现率，按 " +
                    compareRate +
                    "% 算每股 " +
                    fmt(alternative.value) +
                    " 元，按 " +
                    input.wacc +
                    "% 算是 " +
                    fmt(result.value) +
                    " 元。"}
              </span>
              <button onClick={() => set({ ...input, wacc: compareRate })}>
                试试 {compareRate}%
              </button>
            </div>
          )}
          {field("wacc", "折现率", 4, 16)}
          <Slider
            label="市场报价"
            unit="元/股"
            min={1}
            max={150}
            step={0.5}
            value={price}
            set={quote}
          />
          <details class="extra-assumptions">
            <summary>更多估值假设</summary>
            {field("growth", "长期增长率", 0, 6)}
            {field("roic", "稳定期资本回报率", 4, 20)}
            {field("first", "首年税后经营利润增长率", 0, 40)}
            <Slider
              label="预留安全边际"
              unit="%"
              min={0}
              max={60}
              step={1}
              value={margin}
              set={reserve}
            />
            <small class="help">
              沿用{paths[input.path].name}
              路径的后续增长和增量回报率。切换情景会重设折现率、增长率和资本回报率，保留报价和预留比例。
            </small>
          </details>
        </Parameters>
        {result ? (
          <>
            <Results
              name="估值结果"
              metrics={[
                ["每股估值", fmt(result.value), "元"],
                [
                  Math.abs(quoteGap) < 0.005 ? "报价持平" : quoteGap > 0 ? "报价溢价" : "报价折让",
                  fmt(Math.abs(quoteGap / result.value) * 100, 1),
                  "%",
                ],
                ["预留 " + margin + "% 后", fmt(result.value * (1 - margin / 100)), "元"],
              ]}
              note={
                "报价 " +
                fmt(price) +
                " 元" +
                (Math.abs(quoteGap) < 0.005
                  ? "与每股估值相同。"
                  : "，比每股估值" +
                    (quoteGap > 0 ? "高 " : "低 ") +
                    fmt(Math.abs(quoteGap)) +
                    " 元。") +
                (margin === 0
                  ? "当前没有预留安全边际。"
                  : (price > result.value * (1 - margin / 100) + 0.005
                      ? "还没留够设定的 "
                      : "已留出设定的 ") +
                    margin +
                    "% 余地。")
              }
            />
            <section class="panel analysis">
              <div class="row">
                <h2>报价落在哪里？</h2>
                <small>元 / 股</small>
              </div>
              <Comparison price={price} value={result.value} />
              <p class="insight">{lesson}</p>
              <p class="breakeven">
                上面三条为书中原始情景，最后一条跟随你的假设。终值占企业价值的{" "}
                {fmt((result.terminalPV / result.enterprise) * 100, 1)}
                %。报价只用于比较，不会改变估值。折让或溢价按报价与估值的差额占估值的比例计算。
              </p>
            </section>
          </>
        ) : (
          <section class="panel warning" aria-label="估值结果" aria-live="polite">
            <h2>先调整长期增长率</h2>
            {input.growth >= input.wacc ? (
              <p>长期增长率必须低于折现率。两者相等时终值的分母为零，超过时永续公式也不再适用。</p>
            ) : (
              <p>
                本练习假设稳定期有正的自由现金流。增长率达到或超过资本回报率时，利润都要用于再投资，本模型无法按正现金流估算终值。请降低增长率或提高回报率。
              </p>
            )}
            <button class="secondary" onClick={reset}>
              恢复基准情景
            </button>
          </section>
        )}
      </div>
      {result && (
        <>
          <Grid input={input} set={set} />
          <Breakdown input={input} result={result} />
        </>
      )}
      <Reading
        links={[
          ["chapter-10", "第 10 章 · 估值"],
          ["appendix-c", "附录 C · 复算"],
        ]}
        next={["memo", "下一步，研究真实公司"]}
      />
    </>
  )
}
