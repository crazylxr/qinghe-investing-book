import test from "node:test"
import assert from "node:assert/strict"
import { baseShop, simulateShop } from "../src/shop.ts"

test("第 1、2 章同一家店，维持经营与扩张后的两种现金口径", () => {
  const account = simulateShop(baseShop)
  assert.equal(account.revenue, 120)
  assert.equal(account.materials, 42)
  assert.equal(account.operatingProfit, 12)
  assert.equal(account.net.toFixed(2), "9.12")
  assert.equal(account.owner.toFixed(2), "7.12")
  assert.equal(account.breakEvenRevenue.toFixed(1), "101.5")
  const opening = simulateShop({ ...baseShop, expand: true })
  assert.equal(opening.net, account.net)
  assert.equal(opening.owner, account.owner)
  assert.equal(opening.operatingCash.toFixed(2), "8.12")
  assert.equal(opening.afterInvestment.toFixed(2), "-2.88")
})

test("销量降低、租金上调、每单原料上涨各自影响年度现金，亏损时不预支退税", () => {
  assert.equal(simulateShop({ ...baseShop, orders: 7.2 }).net.toFixed(2), "2.88")
  assert.equal(simulateShop({ ...baseShop, rent: 2 }).owner.toFixed(2), "2.32")
  assert.equal(simulateShop({ ...baseShop, cost: 6.25 }).afterInvestment.toFixed(2), "0.72")
  const loss = simulateShop({ ...baseShop, price: 5.25 })
  assert.equal(loss.tax, 0)
  assert.equal(loss.net, -66.6)
  assert.equal(loss.breakEvenRevenue, null)
  assert.equal(simulateShop({ ...baseShop, price: 5 }).breakEvenRevenue, null)
  assert.equal(simulateShop({ ...baseShop, orders: 0 }).revenue, 0)
})
