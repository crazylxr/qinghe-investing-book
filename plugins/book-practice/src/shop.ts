// Money in 万元 per year. Orders in 万单, unit prices in 元 per order.
// Chapter 1's illustrative split A. The book specifies only the total 63 for cash costs.
export const baseShop = {
  orders: 8,
  price: 15,
  cost: 5.25,
  rent: 1.5,
  overhead: 45,
  upkeep: 4,
  working: 1,
  expand: false,
}
export type Shop = typeof baseShop

export function simulateShop(input: Shop) {
  const { orders, price, cost, rent, overhead, working, upkeep, expand } = input
  const revenue = orders * price
  const materials = orders * cost
  const rentYear = rent * 12
  const depreciation = 3
  const interest = 0.6
  const fixed = rentYear + overhead + depreciation
  const contribution = price - cost
  const operatingProfit = revenue - materials - fixed
  const preTax = operatingProfit - interest
  const tax = Math.max(preTax, 0) * 0.2
  const net = preTax - tax
  const owner = net + depreciation - working - upkeep
  const workingTotal = working + (expand ? 3 : 0)
  const capex = upkeep + (expand ? 7 : 0)
  const operatingCash = net + depreciation - workingTotal
  return {
    revenue,
    materials,
    rentYear,
    depreciation,
    interest,
    operatingProfit,
    tax,
    net,
    owner,
    workingTotal,
    capex,
    operatingCash,
    afterInvestment: operatingCash - capex,
    breakEvenRevenue: contribution > 0 ? (fixed / contribution) * price : null,
  }
}
