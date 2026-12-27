import test from "node:test"
import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { dcf, scenario } from "../src/valuation.ts"

const appendix = await readFile(new URL("../../../content/appendix-c.md", import.meta.url), "utf8")

test("附录 C 的三条经营路径逐年复算，含跨到 2043 年的投入和股权桥接", () => {
  for (const [path, title, perShare, pv, terminal] of [
    ["bear", "悲观", "20.5316", "2561.1970", "3068.1747"],
    ["base", "基准", "35.0215", "3230.1593", "6746.1763"],
    ["bull", "乐观", "61.5052", "4332.4937", "13588.9598"],
  ]) {
    const result = dcf(scenario(path))
    const rows = appendix
      .split("### " + title + "路径")[1]
      .split("###")[0]
      .split("\n")
      .filter((row) => /^\| 20\d\d /.test(row))
    assert.equal(rows.length, 12)
    assert.equal(result.years.length, 12)
    for (const [i, row] of rows.entries()) {
      const cells = row
        .replaceAll(",", "")
        .split("|")
        .map((v) => v.trim())
      const year = result.years[i]
      assert.equal(year.year, Number(cells[1]))
      for (const [j, key] of ["profit", "investment", "fcff", "present"].entries()) {
        assert.equal(year[key].toFixed(4), cells[j + 4], title + " " + year.year + " " + key)
      }
    }
    assert.equal(result.explicit.toFixed(4), pv)
    assert.equal(result.terminalPV.toFixed(4), terminal)
    assert.equal(result.value.toFixed(4), perShare)
  }
})

test("固定经营计划后复现附录 42 格，折现率等于长期回报时增长不抬高估值", () => {
  const grid = appendix
    .split("## 三、42格")[1]
    .split("## 四、")[0]
    .split("\n")
    .filter((row) => /^\| \d/.test(row))
  assert.equal(grid.length, 6)
  for (const line of grid) {
    const [label, ...values] = line
      .slice(1, -1)
      .split("|")
      .map((v) => v.trim())
    assert.equal(values.length, 7)
    for (const [i, expected] of values.entries()) {
      const result = dcf({ ...scenario("base"), growth: parseFloat(label), wacc: 7.5 + 0.5 * i })
      assert.equal(result.value.toFixed(2), expected)
    }
  }
})
test("增长触及折现率，或稳定回报不足以支持增长时停止估值", () => {
  for (const input of [
    { wacc: 4, growth: 4 },
    { wacc: 4, growth: 5 },
    { roic: 0 },
    { roic: 3, growth: 4 },
    { wacc: NaN },
  ]) {
    assert.equal(dcf({ ...scenario("base"), ...input }), null)
  }
})
