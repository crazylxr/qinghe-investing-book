// Appendix C. Rates are in percentage points. Cash flows in 万元. Shares in 万股.
export const paths = {
  bear: {
    name: "悲观",
    wacc: 10.5,
    growth: 2,
    roic: 8,
    rates: [10, 9, 8, 7, 6, 5, 4.5, 4, 3.5, 3, 2.5, 2],
    returns: [10, 10, 9.5, 9.5, 9, 9, 8.5, 8.5, 8, 8, 8, 8],
  },
  base: {
    name: "基准",
    wacc: 9,
    growth: 3,
    roic: 9,
    rates: [18, 16, 14, 12, 10, 8, 7, 6, 5, 4, 3.5, 3],
    returns: [15, 15, 14, 14, 13, 13, 12, 12, 11, 10, 9.5, 9],
  },
  bull: {
    name: "乐观",
    wacc: 8,
    growth: 3.5,
    roic: 10,
    rates: [24, 22, 20, 18, 15, 11, 9, 7, 5.5, 4.5, 4, 3.5],
    returns: [20, 20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10],
  },
}
export type Path = keyof typeof paths
export function scenario(path: Path) {
  const { wacc, growth, roic, rates } = paths[path]
  return { path, wacc, growth, roic, first: rates[0] }
}
export type Assumptions = ReturnType<typeof scenario>

export function dcf(input: Assumptions) {
  const { path, wacc, growth, roic, first } = input
  if (
    ![wacc, growth, roic, first].every(Number.isFinite) ||
    growth < 0 ||
    growth >= wacc ||
    growth >= roic
  )
    return null
  const { rates, returns } = paths[path]
  const discount = 1 + wacc / 100
  const retention = growth / roic
  let profit = 604.8
  const years = rates.map((rate, i) => {
    const increase = i === 0 ? first : rate
    profit *= 1 + increase / 100
    // Use NEXT year's growth and return. The final explicit year funds the first steady year.
    const investment = profit * (i === rates.length - 1 ? retention : rates[i + 1] / returns[i + 1])
    const fcff = profit - investment
    return {
      year: 2031 + i,
      increase,
      returnRate: returns[i],
      profit,
      investment,
      fcff,
      present: fcff / discount ** (i + 1),
    }
  })
  const explicit = years.reduce((sum, row) => sum + row.present, 0)
  const steadyCash = profit * (1 + growth / 100) * (1 - retention)
  const terminal = steadyCash / ((wacc - growth) / 100)
  const terminalPV = terminal / discount ** years.length
  const enterprise = explicit + terminalPV
  const equity = enterprise - 500 + 1030.1
  const value = equity / 300
  return { years, explicit, steadyCash, terminal, terminalPV, enterprise, equity, value, retention }
}
