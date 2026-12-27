import test from "node:test"
import assert from "node:assert/strict"
import {
  chapters,
  practiceOrigin,
  spotUrl,
  effectiveMode,
  validSpot,
  journalText,
} from "../plugins/book-toolbar/src/book.ts"
import { search } from "../plugins/book-toolbar/src/search.ts"
import { concepts, conceptFor } from "../plugins/book-toolbar/src/glossary.ts"

test("keep coherent paths through every chapter and reject unknown practice origins", () => {
  assert.equal(chapters.length, 19)
  assert.equal(practiceOrigin("chapter-02").next.id, "chapter-03")
  assert.equal(practiceOrigin("chapter-11").next.id, "conclusion")
  assert.equal(practiceOrigin("appendix-e").next, null)
  for (const s of ["home", null, "https://example.org", "//example.org", "../chapter-01"])
    assert.equal(practiceOrigin(s), null)
  const spot = {
    chapter: "chapter-02",
    anchor: "折旧/经营",
    section: "折旧",
    quote: "资产",
    progress: 35,
  }
  assert.equal(spotUrl(spot), "/chapter-02#" + encodeURIComponent(spot.anchor))
  assert.equal(validSpot(spot), true)
  assert.equal(validSpot({ ...spot, chapter: "//elsewhere" }), false)
  assert.equal(validSpot(null), false)
  assert.match(
    journalText([{ stage: "home", choice: "不买", date: "2026-12-27", reason: "等账本" }], [spot]),
    /等账本[\s\S]*chapter-02/,
  )
})
test("only offer reading modes that fit", () => {
  assert.equal(effectiveMode("three", 390), "single")
  assert.equal(effectiveMode("three", 1024), "two")
  assert.equal(effectiveMode("three", 1280), "three")
  assert.equal(effectiveMode("focus", 1024), "focus")
})
test("heading phrase beats an unrelated chapter and full paragraph; keep exact anchor and excerpt", () => {
  const text = "我想知道折旧为什么加回来"
  const data = [
    { chapter: "chapter-10", heading: "价值", anchor: "其他", text },
    { chapter: "chapter-03", heading: "成长", anchor: "下一章", text: "折旧 加回来" },
    {
      chapter: "chapter-02",
      heading: "折旧为什么加回来，却不能被忘掉",
      anchor: "折旧",
      text: "设备折旧",
    },
    {
      chapter: "chapter-02",
      heading: "折旧为什么加回来，却不能被忘掉",
      anchor: "p2",
      text: "设备折旧",
    },
  ]
  const hits = search(data, "折旧为什么加回来")
  assert.equal(hits[0].anchor, "折旧")
  assert.equal(hits.filter((h) => h.chapter === "chapter-02").length, 1)
  assert.equal(search(data, "折旧 加回来").at(0).chapter, "chapter-02")
  assert.equal(search(data, "？").length, 0)
  assert.equal(search(data, "不存在的关键词").length, 0)
})

test("金额搜索保留小数，避免相差十倍的误命中", () => {
  const rows = [
    { chapter: "chapter-02", anchor: "p1", heading: "核对", text: "净利润9.1万元" },
    { chapter: "chapter-03", anchor: "p2", heading: "开店", text: "投资91万元" },
  ]
  assert.deepEqual(
    search(rows, "91万元").map((h) => h.anchor),
    ["p2"],
  )
  assert.deepEqual(
    search(rows, "9.1万元").map((h) => h.anchor),
    ["p1"],
  )
})

test("读者能用问句、别名和全角缩写查词，每个词都指向已发布的章节", () => {
  for (const item of concepts) {
    assert.ok(
      chapters.some((c) => c.id === item.chapter),
      item.name,
    )
    for (const n of [item.name, ...item.aliases]) assert.equal(conceptFor(n), item)
  }
  assert.equal(conceptFor("请问什么是折旧？"), conceptFor("折旧"))
  assert.equal(conceptFor("ＲＯＩＣ 是什么意思？")?.name, "投入资本回报率")
  assert.equal(conceptFor("P/E 怎么算")?.name, "市盈率")
  assert.equal(conceptFor("折旧为什么加回来"), undefined)
})
test("优先阅读解释，避免把 FCF、FCFF 和汉字片段混为一谈", () => {
  const row = (chapter, heading, text) => ({ chapter, heading, anchor: heading, text })
  const data = [
    row("chapter-11", "1. ROIC 是多少", "参考答案"),
    row("chapter-03", "新店回报", "投入资本回报率表示什么"),
    row("chapter-02", "能留下多少", "FCF/现金流"),
    row("chapter-10", "现金流估值", "FCFF 与 FCFE"),
    row("chapter-11", "经营波动", "能恢复利润吗"),
    row("chapter-11", "新店投入", "为什么复利失效"),
    row("chapter-09", "市价", "从 P/E 到每股盈余"),
  ]
  assert.equal(search(data, "请问什么是ROIC")[0].chapter, "chapter-03")
  assert.deepEqual(
    search(data, "FCF").map((x) => x.chapter),
    ["chapter-02"],
  )
  assert.deepEqual(
    search(data, "复利").map((x) => x.anchor),
    ["新店投入"],
  )
  assert.equal(search(data, "PE")[0].chapter, "chapter-09")
})
