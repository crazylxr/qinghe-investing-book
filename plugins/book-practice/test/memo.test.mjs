import test from "node:test"
import assert from "node:assert/strict"
import { calculateCash, audit, emptyDraft } from "../src/research.ts"

test("年报数字支持千分位、全角和括号支出，空白、无效数字与零分别处理", () => {
  assert.deepEqual(calculateCash("1,320,566", "（449，095）"), {
    net: 1320566,
    equipment: 449095,
    remainder: 871471,
  })
  assert.equal(calculateCash("4,747.5", "-2,305.5").remainder, 2442)
  assert.equal(calculateCash("0", "0").remainder, 0)
  assert.equal(calculateCash("（30）", "5").remainder, -35)
  for (const raw of ["", "  ", "25e3", "1,23", "--", "2.1.1", "1万元", "NaN", "0xFF"]) {
    assert.equal(calculateCash(raw, "1").remainder, null)
  }
})
test("核对两家企业各自的报告期和单位，识别古茗未扣税及上期数字，允许自选企业注明来源", () => {
  const draft = { ...emptyDraft, net: "1,566,391", equipment: "398845" }
  assert.match(audit("guming", draft).net, /所得税/)
  assert.match(audit("guming", draft).equipment, /上年/)
  assert.deepEqual(audit("guming", { ...draft, net: "1320566", equipment: "(449,095)" }), {})
  assert.deepEqual(
    audit("starbucks", {
      ...draft,
      net: "4747.5",
      equipment: "2305.5",
      priorNet: "6095.6",
      priorEquipment: "2777.5",
    }),
    {},
  )
  assert.deepEqual(audit("custom", draft), {})
})

test("备忘录能带走年报来源、两期差额、反证和复核条件，未完成时如实标注", async () => {
  const { summary, markdown } = await import("../src/research.ts")
  const unfinished = summary("guming", emptyDraft)
  assert.equal(unfinished.complete, false)
  assert.match(markdown(unfinished), /草稿/)
  assert.doesNotMatch(markdown(unfinished), /871,471/)
  const done = summary("starbucks", {
    ...emptyDraft,
    date: "2026-01-01",
    net: "4747.5",
    equipment: "2305.5",
    priorNet: "6095.6",
    priorEquipment: "2777.5",
    business: "直营门店",
    evidence: "按收入分部查证",
    meaning: "查存货",
    risk: "关店成本",
    valuation: "暂不估，缺少租约资料",
    action: "继续调查",
    reason: "需要确认能否延续",
    condition: "如客流下降则重新评估",
    review: "下一期季报",
  })
  const text = markdown(done)
  assert.equal(done.complete, true)
  for (const item of [
    "星巴克",
    "www.sec.gov",
    "2,442",
    "3,318.1",
    "876.1",
    "关店成本",
    "如客流下降则重新评估",
    "下一期季报",
    "百万美元",
    "继续调查",
    "需要确认能否延续",
  ])
    assert.ok(text.includes(item), item)
  const draft = markdown(
    summary("custom", { ...emptyDraft, company: "A <b>新店</b>", net: "1,0", equipment: "0" }),
  )
  assert.doesNotMatch(draft, /<b>|星巴克|古茗|undefined|NaN/)
  assert.match(draft, /1,0/)
})

test("三问简版能独立完成，加入更多分析后绝不遗漏原有文字", async () => {
  const { summary, markdown } = await import("../src/research.ts")
  const draft = {
    ...emptyDraft,
    net: "1320566",
    equipment: "449095",
    date: "2026-12-27",
    business: "提供原料和设备",
    evidence: "核对报告分部收入",
    condition: "客流下降时重新调查",
  }
  const short = summary("guming", draft)
  assert.ok(short.compact && short.complete)
  assert.match(markdown(short), /简版/)
  assert.doesNotMatch(markdown(short), /草稿|待填|最强的反证/)
  const extended = summary("guming", { ...draft, risk: "也可能新店在分流" })
  assert.ok(!extended.compact && !extended.complete)
  assert.match(markdown(extended), /草稿[\s\S]*也可能新店在分流/)
  assert.match(markdown(extended), /客流下降时重新调查/)
})

test("手机从年报复制窄空格和不换行空格作千分位时仍可核对，混排或错位不得吞掉", () => {
  assert.equal(calculateCash("1\u202f320\u202f566", "（449\u00a0095）").remainder, 871471)
  assert.equal(calculateCash("4 747.5", "−2 305.5").remainder, 2442)
  for (const malformed of ["1 23 456", "4  747", "1 320,566", "12 34", "1\n230", "(-120)"])
    assert.equal(calculateCash(malformed, "0").remainder, null)
})
