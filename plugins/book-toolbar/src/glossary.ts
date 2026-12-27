// Short, in-context readings of the book's own examples. "chapter" also
// breaks ties between a primary explanation and a passing mention elsewhere.
export type Concept = {
  name: string
  aliases: string[]
  chapter: string
  meaning: string
  example: string
}

const entry = (
  chapter: number | "appendix-b",
  name: string,
  meaning: string,
  example: string,
  ...aliases: string[]
): Concept => ({
  chapter: typeof chapter === "number" ? "chapter-" + String(chapter).padStart(2, "0") : chapter,
  name,
  meaning,
  example,
  aliases,
})

export const concepts = [
  entry(
    11,
    "复利",
    "赚到的钱也能继续产生回报。",
    "如果今年留下的利润投进新店，明年新老两家店都能赚钱，就有机会产生复利。",
  ),
  entry(
    0,
    "股票",
    "一股代表公司所有权中的一小份。",
    "买几股青禾，你有股东的权利，但不能直接从收银台拿钱。",
  ),
  entry(
    0,
    "股东",
    "拥有公司一部分股份的人。",
    "即便青禾今年赚钱，留在公司开新店的钱也不会自动打到你的账户。",
  ),
  entry(
    1,
    "商业模式",
    "弄清楚谁付钱、买什么，成本和经营风险又由谁承担。",
    "同样一杯奶茶，直营店收顾客的钱，加盟品牌还可能靠卖原料和设备赚钱。",
  ),
  entry(
    1,
    "营业收入",
    "一定时期里，企业提供商品或服务后确认的收入。",
    "青禾卖出 8 万单，平均每单收入 15 元，全年营业收入是 120 万元。",
    "营收",
  ),
  entry(
    "appendix-b",
    "GMV",
    "一段时间内顾客在平台或门店成交的总金额，范围要看披露。",
    "加盟店卖出的奶茶记入门店成交额，总部只能确认自己提供商品和服务的收入。",
    "成交总额",
  ),
  entry(
    1,
    "毛利率",
    "收入中扣除销售成本后剩下的比例。",
    "在青禾，每卖 100 元，原料和包装花 35 元，毛利率为 65%。还要付房租和工资。",
    "毛利润率",
  ),
  entry(
    1,
    "毛利",
    "营业收入减去销售成本。",
    "青禾收入 120 万元，先减掉原料和包装 42 万元，剩下 78 万元毛利。",
    "毛利润",
  ),
  entry(
    1,
    "EBIT",
    "息税前利润，先看付利息和所得税之前赚了多少。",
    "青禾从 120 万元收入中扣掉原料、人工房租等经营费用和折旧，剩下 12 万元。",
    "息税前利润",
  ),
  entry(
    1,
    "净利润",
    "按本期收入扣掉成本、费用和税等之后的利润。",
    "青禾有些设备早已付款，今年还要计提折旧。所以今年的利润和现金变化会不同。",
  ),
  entry(
    1,
    "正常化利润",
    "把有证据的一次性因素或漏算的成本调整后，估计日常经营能赚多少。",
    "老板没给自己发工资。接手后若得请店长，就要把这份工资补进成本。",
    "正常化净利润",
  ),
  entry(
    1,
    "盈亏平衡",
    "在给定成本和售价下，收入刚好覆盖成本。",
    "房租不变时，先算每杯扣完原料后能留下多少，再算要卖多少杯才够付固定开销。",
    "保本线",
    "盈亏平衡点",
  ),
  entry(
    2,
    "财报",
    "企业定期公布的一份经营和财务记录。入门时，先把三张表和相关附注放在一起看。",
    "青禾一年赚多少，看利润表。年末有多少钱，看资产负债表。钱从哪来、花到哪去，再查现金流量表。",
    "财务报告",
  ),
  entry(
    2,
    "利润表",
    "看一段时间内卖了多少、花了多少，最后赚了多少。",
    "想核对老板说的“去年赚了 15 万”，先找全年的收入和成本。",
  ),
  entry(
    2,
    "资产负债表",
    "看某一个时点，店里有什么、欠别人多少、剩多少属于股东。",
    "12 月 31 日账上有 5.1 万元，只能说明那一天的余额。",
  ),
  entry(
    2,
    "现金流量表",
    "把一段时间内的现金收付分成经营、投资和筹资三类。",
    "卖奶茶收款、买机器付款、向银行借款，分别落在这三类里。",
  ),
  entry(
    2,
    "现金流",
    "一段时间内实际流入和流出的现金。",
    "买机器时可能一次付清，利润表却会分几年记成本。",
  ),
  entry(
    2,
    "折旧",
    "把一台设备的成本分到预计使用的各年。",
    "制冰机买入时已经付钱。今年计提折旧会减少利润，算现金时要把这笔非现金费用加回来。以后换机器仍要花钱。",
  ),
  entry(
    2,
    "营运资本",
    "本书关注日常经营要先垫进去的资金。",
    "先买茶叶会占钱，供应商允许下月再付就能少垫一些。算现金流时要看这笔占用增加了多少。",
    "经营营运资本",
    "NWC",
  ),
  entry(
    2,
    "资本开支",
    "买入或更新设备等长期资产的支出。",
    "青禾维持老店花 4 万元，准备开新店再花 7 万元。两笔钱的目的不同。",
    "Capex",
    "资本支出",
  ),
  entry(
    2,
    "经营现金流",
    "一段时间里，日常经营收到的现金减去付出的现金。",
    "青禾的 8.1 万元是用调整后的利润等估出来的，还要查原始流水才知道当年的实际数。",
    "CFO",
    "经营活动现金流",
  ),
  entry(
    2,
    "正常化经营现金流代理值",
    "把接手后的利润和日常经营占用的资金放在一起，试算一年经营能留下多少钱。",
    "青禾按 9.1 万元利润，加回 3 万元折旧摊销，扣掉 4 万元新增周转金，得到 8.1 万元。要知道去年实际收了多少钱，还得查流水。",
    "经营现金流代理值",
  ),
  entry(
    2,
    "维持性资本开支",
    "为了让现有生意继续运转，花在设备等长期资产上的钱。",
    "旧制冰机到期换新，算维持。给第二家店买新机器，算扩张。",
  ),
  entry(
    2,
    "正常化所有者现金",
    "按书中单店的假设，维持老店经营、不再开新店，估计一年能留下多少钱。",
    "青禾按 9.1 万元利润，加回 3 万元折旧摊销，扣掉老店新增周转金 1 万元、设备更新费 4 万元，剩 7.1 万元。这和年末的银行余额是两回事。",
    "所有者现金",
  ),
  entry(
    2,
    "自由现金流",
    "先看经营带来的现金，再扣掉需要投入的资金。不同算法留下的钱归不同的人。",
    "第二章的快速算法用经营现金流估计值 8.1 万元减去全部资本开支 11 万元，得到负 2.9 万元。",
    "FCF",
  ),
  entry(
    3,
    "税后经营利润",
    "先算经营本身的利润，再扣对应的税，暂时不考虑怎样借钱。",
    "青禾的息税前利润为 12 万元，按书中 20% 的税率计算，税后经营利润为 9.6 万元。",
    "NOPAT",
  ),
  entry(
    3,
    "投入资本回报率",
    "看生意里每占用一元资本，一年产生多少税后经营利润。",
    "青禾用 9.6 万元税后经营利润除以平均投入的 48 万元，得到 20%。再开一家店，还要单独算。",
    "ROIC",
    "投资资本回报率",
  ),
  entry(
    3,
    "净资产收益率",
    "从股东角度看，一年赚到的净利润占平均股东权益的比例。",
    "借款会影响这个比例。比较两家店时，也要看看各自借了多少钱。",
    "ROE",
  ),
  entry(
    3,
    "再投资率",
    "看这门生意把多少税后经营利润继续投了进去。",
    "开新店要先垫设备和周转金。增长越费钱，能留下的现金就越少。",
  ),
  entry(
    4,
    "增量ROIC",
    "单看新投进去的那笔钱，能多赚多少税后经营利润。",
    "把同一批新店成熟后产生的利润，和开出这批店投入的资本放在一起算。",
    "增量资本回报率",
  ),
  entry(
    5,
    "护城河",
    "让一家店在对手加入后仍能保住顾客和回报的优势。",
    "隔壁也开始卖奶茶了。看老顾客是否仍来、价格能否守住，才有证据判断。",
    "竞争优势",
  ),
  entry(
    7,
    "利息保障倍数",
    "用息税前利润除以当期利息，看看利润能覆盖几次利息。",
    "即使利息付得起，还得查本金哪天到期，那天账上有多少钱。",
  ),
  entry(
    8,
    "现金分红",
    "公司把一部分可分配的利润用现金发给股东。",
    "假设青禾每股派 0.5 元，你持有 100 股，对应的税前现金是 50 元。下一年派多少要看新的分配方案。",
    "分红",
    "现金股息",
  ),
  entry(
    8,
    "股息率",
    "一年每股现金股息与股价的比值。",
    "用去年的分红和今天的价格算时，别忘了先问今年还能否分出同样多的钱。",
  ),
  entry(
    8,
    "回购",
    "公司拿钱买回自己发行的股票。",
    "如果同时发行新股，老股东的持有比例是否提高，还得看总股数的净变化。",
    "股票回购",
  ),
  entry(
    9,
    "市值",
    "用同一时点的股价乘以发行在外的股票数量。",
    "这是市场给全体股东份额的报价，还没把公司的借款和现金单独算进去。",
    "总市值",
  ),
  entry(
    9,
    "每股收益",
    "看归属于普通股股东的利润，平均到每股有多少。",
    "股数有变化时，先核对年报用的是哪一种股数，再比较两年的每股收益。",
    "EPS",
  ),
  entry(
    9,
    "市盈率",
    "用股价除以同一口径的每股收益，看看为每一元盈利付了多少钱。",
    "遇到一次性收益或亏损时，先弄清利润是否能持续，再看这个倍数。",
    "PE",
    "P/E",
  ),
  entry(
    9,
    "企业价值",
    "把股东和债权人的份额放到一起看整门生意的价值。",
    "按市场报价算时，青禾从市值加上有息负债，再减去可单独扣除的现金。",
    "EV",
  ),
  entry(
    10,
    "估值",
    "按一组假设，估计今天这门生意值多少钱。",
    "同一家茶铺，如果能留下的现金变少，或你要求的回报变高，算出的价值就会改变。",
  ),
  entry(
    10,
    "折现率",
    "把未来收到的钱换算成今天的价值时，采用的回报要求。",
    "对同一笔未来现金，要求的回报越高，今天愿意付的钱就越少。",
  ),
  entry(
    10,
    "企业自由现金流",
    "经营和再投资之后，留给股东与债权人的现金。",
    "青禾从税后经营利润出发，加回折旧，再扣设备投入和经营营运资本的增加。",
    "FCFF",
  ),
  entry(
    10,
    "股权自由现金流",
    "在再投资和借还款之后，可归普通股股东的现金。",
    "同一家公司今年若要还一大笔本金，股东能留下的钱也会受影响。",
    "FCFE",
  ),
  entry(
    10,
    "加权平均资本成本",
    "把股东和债权人要求的回报按资金比重合在一起，债务还要考虑税的影响。",
    "第十章用它把未来属于双方的企业自由现金流折回今天。",
    "WACC",
  ),
  entry(
    10,
    "现金流折现",
    "估计未来各年能留下多少钱，再分别换算成今天的价值并相加。",
    "青禾先逐年预测 12 年，再估计第 12 年之后的价值。",
    "DCF",
    "现金流折现法",
  ),
  entry(
    10,
    "终值",
    "逐年预测结束时，剩余所有年份的现金在那个时点合起来值多少。",
    "青禾先站在 2042 年末看更远的将来，再把这个数折回 2030 年末。",
  ),
  entry(
    10,
    "安全边际",
    "估算难免有误，给报价和估值之间留出一段距离。",
    "在书中练习里，每股估值 35.02 元，若预留两成，对应约 28.02 元。两成是练习假设。",
  ),
]

const normalize = (value: string) =>
  value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s。？！?!，,“”「」]/gu, "")
const lookup = new Map(
  concepts.flatMap((item) =>
    [item.name, ...item.aliases].map((name) => [normalize(name), item] as const),
  ),
)
export function conceptFor(query: string) {
  const q = normalize(query)
    .replace(/^(?:请问)?(?:什么是|什么叫做?|怎么理解|如何理解|解释一下|啥是|请解释)?/, "")
    .replace(
      /(?:是?什么意思|是?啥意思|是什么|是指什么|怎么[计]?算|的含义|的意思|指什么|怎么算的)$/,
      "",
    )
  return lookup.get(q)
}
export function conceptTitle(item: Concept) {
  const acronym = item.aliases.find((a) => /^[A-Za-z]+$/.test(a))
  return item.name + (acronym ? " · " + acronym : "")
}

// Keep the original text intact. One subtle definition per paragraph, and
// only the first eligible occurrence of a concept in a chapter gets a control.
const phrases = Array.from(lookup.keys())
  .sort((a, b) => b.length - a.length)
  .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
  .join("|")
const words = new RegExp(phrases, "giu")
export function addGlossary(article: HTMLElement) {
  const seen = new Set<Concept>()
  const controls: HTMLElement[] = []
  for (const p of article.querySelectorAll<HTMLElement>(
    ".markdown-preview-view > p[data-read-block]",
  )) {
    if (p.closest("details") || p.querySelector("img") || p.querySelector(":scope > em:only-child"))
      continue
    const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT)
    let node: Text | null
    next: while ((node = walker.nextNode() as Text | null)) {
      if (node.parentElement?.closest("a,button,code,.katex,sup")) continue
      const s = node.data
      for (const match of s.matchAll(words)) {
        const term = match[0],
          i = match.index!,
          item = lookup.get(normalize(term))
        if (!item || seen.has(item) || (term === "复利" && s[i - 1] === "恢")) continue
        if (
          /^[a-z]/i.test(term) &&
          (/[A-Za-z]/.test(s[i - 1] || "") || /[A-Za-z]/.test(s[i + term.length] || ""))
        )
          continue
        seen.add(item)
        const b = document.createElement("button")
        b.type = "button"
        b.className = "explain-term"
        b.textContent = term
        b.setAttribute("aria-label", "解释" + term)
        b.setAttribute("aria-haspopup", "dialog")
        b.title = "查看解释"
        const matchNode = node.splitText(i)
        matchNode.splitText(term.length)
        matchNode.replaceWith(b)
        controls.push(b)
        break next
      }
    }
  }
  return () => controls.forEach((b) => b.replaceWith(document.createTextNode(b.textContent || "")))
}
