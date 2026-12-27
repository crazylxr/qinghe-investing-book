import assert from "node:assert/strict"
import test from "node:test"
import { readFile } from "node:fs/promises"
import { open, origin } from "./book-browser.mjs"

const button = (page, name) => page.getByRole("button", { name, exact: true })
const link = (page, name) => page.getByRole("link", { name, exact: true })
const heading = "折旧为什么加回来，却不能被忘掉"
const point = "折旧为什么加回来却不能被忘掉"
const atAnchor = (page, id) =>
  page.waitForFunction((id) => {
    const y = document.getElementById(id)?.getBoundingClientRect().top
    const bar = document.querySelector(".bar-inner")?.getBoundingClientRect().bottom
    return y >= bar - 1 && y < bar + 40
  }, id)
const lastAt = (page, id) =>
  page.waitForFunction(
    (id) => JSON.parse(localStorage.getItem("qinghe-last-v1"))?.anchor === id,
    id,
  )
const mode = (page, name) => page.waitForSelector("html[data-reading-layout=" + name + "]")
const noOverflow = async (page) => {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
}

test("首次选择、搜索、书签、跨页续读和手记导出都能回到第二章的同一段", async (t) => {
  const p = await open(t, "/")
  assert.equal(await p.locator(".continue-book").count(), 0)
  await button(p, "愿意买").click()
  await p.getByLabel("判断理由").pressSequentially("先看看账本")
  await button(p, "完成").click()
  await p.locator(".book-start-reading").click()
  await p.waitForURL(/\/preface$/)
  await p.keyboard.press("Control+k")
  const field = p.getByRole("textbox", { name: "搜索全书" })
  await field.waitFor()
  assert.ok(await field.evaluate((e) => e === document.activeElement))
  await field.fill("折旧为什么加回来")
  const best = p.locator("[data-reader-hit]").first()
  await best.waitFor()
  assert.match(await best.innerText(), /第二章[\s\S]*折旧为什么加回来，却不能被忘掉[\s\S]*3万元/)
  await field.press("Enter")
  await p.waitForURL(/chapter-02#/)
  await atAnchor(p, point)
  await button(p, "本章").click()
  assert.equal(await p.locator(".section-link[aria-current]").innerText(), heading)
  const paragraph = await p.evaluate(
    (id) => document.getElementById(id).nextElementSibling.id,
    point,
  )
  await p.evaluate(
    (id) => document.getElementById(id).scrollIntoView({ behavior: "instant" }),
    paragraph,
  )
  await lastAt(p, paragraph)
  await button(p, "添加书签").click()
  await button(p, "移除当前书签").waitFor()
  await button(p, "阅读设置").click()
  await button(p, "增大字号").click()
  await button(p, "宽松").click()
  await button(p, "关闭阅读设置").click()
  await atAnchor(p, paragraph)
  await link(p, "青禾茶铺首页").click()
  const resume = p.locator(".continue-book")
  await resume.waitFor()
  assert.ok((await resume.innerText()).includes(heading))
  assert.equal(await resume.getAttribute("href"), "/chapter-02#" + paragraph)
  await p.reload()
  await resume.click()
  await atAnchor(p, paragraph)
  await button(p, "移除当前书签").waitFor()
  assert.equal(
    await p
      .locator("article")
      .first()
      .evaluate((el) => getComputedStyle(el).fontSize),
    "20px",
  )
  await button(p, "信息还不够").click()
  await p.getByLabel("判断理由").fill("先核实设备投入")
  await button(p, "完成").click()
  await button(p, "阅读手记").click()
  assert.match(await p.locator(".journey-compare").innerText(), /愿意买[\s\S]*信息还不够/)
  const download = p.waitForEvent("download")
  await button(p, "导出手记").click()
  const contents = await readFile(await (await download).path(), "utf8")
  assert.match(contents, /先看看账本[\s\S]*先核实设备投入[\s\S]*我的书签/)
  assert.ok(contents.includes("/chapter-02#" + paragraph))
  await p.locator(".reader-marks a").click()
  await atAnchor(p, paragraph)
  await button(p, "阅读手记").click()
  await button(p, "清空手记").click()
  await button(p, "确认清空").click()
  assert.equal(await p.locator(".recorded,.reader-marks a").count(), 0)
  await button(p, "清除阅读位置").click()
  await button(p, "关闭阅读手记").click()
  await link(p, "青禾茶铺首页").click()
  await p.locator(".book-home").waitFor()
  assert.equal(await p.locator(".continue-book").count(), 0)
})

test("手机目录支持章内定位、自动跟随、本章开头、全书切章和可操作的阅读设置", async (t) => {
  const p = await open(t, "/chapter-02", 390)
  const menu = button(p, "目录")
  await menu.click()
  assert.equal(await p.locator(".open-directory").getAttribute("aria-expanded"), "true")
  assert.equal(await button(p, "本章").getAttribute("aria-pressed"), "true")
  await link(p, heading).click()
  await atAnchor(p, point)
  await menu.click()
  await p.locator(".section-link[aria-current]").waitFor()
  assert.equal(await p.locator(".section-link[aria-current]").innerText(), heading)
  await p.locator(".section-link").last().click()
  await p.waitForFunction(() => scrollY > 10000)
  await menu.click()
  const selected = p.locator(".section-link[aria-current]")
  await selected.waitFor()
  await p.waitForFunction(() => {
    const el = document.querySelector(".section-link[aria-current]")
    return !!el && el.getBoundingClientRect().bottom < innerHeight
  })
  await p.locator(".dir-top").click()
  await p.waitForFunction(() => scrollY < 2)
  await menu.click()
  await button(p, "全书").click()
  await p.locator(".chapter-link[href='/chapter-03']").click()
  await p.waitForURL(/chapter-03$/)
  await mode(p, "single")
  await button(p, "阅读设置").click()
  assert.equal(await p.locator("[data-layout-choice]").count(), 0)
  await button(p, "减小字号").click()
  await button(p, "紧凑").click()
  await p.keyboard.press("Escape")
  await p.locator("dialog").waitFor({ state: "detached" })
  assert.equal(
    await p
      .locator("article")
      .first()
      .evaluate((el) => getComputedStyle(el).fontSize),
    "15px",
  )
  assert.equal(
    await p.evaluate(() => document.activeElement.getAttribute("aria-label")),
    "阅读设置",
  )
  await noOverflow(p)
})

test("宽屏偏好在平板上退回两栏，回到宽屏恢复三栏，专注模式可以原路退出", async (t) => {
  const p = await open(t, "/chapter-02", 1440)
  await button(p, "阅读设置").click()
  await button(p, "三栏").click()
  await mode(p, "three")
  await button(p, "关闭阅读设置").click()
  assert.ok(await p.locator(".right .reading-directory").isVisible())
  await p.setViewportSize({ width: 1024, height: 768 })
  await mode(p, "two")
  await button(p, "阅读设置").click()
  assert.equal(await p.locator("[data-layout-choice=three]").count(), 0)
  await button(p, "关闭阅读设置").click()
  await p.setViewportSize({ width: 1440, height: 900 })
  await mode(p, "three")
  await button(p, "收起目录").click()
  await mode(p, "focus")
  await button(p, "展开目录").click()
  await mode(p, "two")
  assert.equal(await p.locator(".sidebar .reading-directory:visible").count(), 1)
})

test("小屏横向表格给出提示，搜索失败可重试，取消后保留阅读位置", async (t) => {
  const p = await open(t, "/chapter-02", 320)
  const table = p.locator("article table[aria-describedby]").first()
  await table.waitFor()
  await table.scrollIntoViewIfNeeded()
  const id = await table.getAttribute("aria-describedby")
  assert.match(await p.locator("#" + id).innerText(), /左右滑动/)
  await table.evaluate((el) => (el.scrollLeft = el.scrollWidth))
  await p.waitForFunction((id) => document.getElementById(id).textContent.includes("向左"), id)
  await noOverflow(p)
  const before = await p.evaluate(() => scrollY)
  await p.route(
    "**/static/reader-index.json",
    (r) => r.fulfill({ status: 503, body: "unavailable" }),
    { times: 1 },
  )
  await button(p, "搜索").click()
  await button(p, "折旧为什么加回来").click()
  await button(p, "重新加载").click()
  await p.locator("[data-reader-hit]").first().waitFor()
  await button(p, "取消").click()
  assert.ok(Math.abs(before - (await p.evaluate(() => scrollY))) < 3)
  await button(p, "搜索").click()
  assert.equal(await p.getByRole("textbox", { name: "搜索全书" }).inputValue(), "折旧为什么加回来")
  await p.keyboard.press("Escape")
  assert.equal(await p.evaluate(() => document.activeElement.getAttribute("aria-label")), "搜索")
})

test("正文练习跨工具保留来路，第二章一键返回或继续第三章，直达练习能顺序学习", async (t) => {
  const p = await open(t, "/chapter-02", 390)
  await p.locator("#book-practice a").click()
  await p.waitForURL(/#shop--chapter-02$/)
  await button(p, "订单少一成").click()
  assert.match(await p.getByRole("region", { name: "年度经营结果" }).innerText(), /0\.88/)
  await p.getByRole("link", { name: /估值计算/ }).click()
  await p.waitForURL(/#valuation--chapter-02$/)
  assert.match(await p.locator(".scope").innerText(), /独立假设/)
  await link(p, "回到第二章刚才的位置").click()
  await atAnchor(p, "book-practice")
  await p.locator("#book-practice a").click()
  await link(p, "继续阅读第三章").click()
  await p.waitForURL(/chapter-03$/)
  await p.goto(origin + "/practice/#shop")
  await link(p, "下一步，给青禾估值").click()
  await p.waitForURL(/#valuation$/)
  await link(p, "下一步，研究真实公司").click()
  await p.waitForURL(/#memo$/)
  await link(p, "全书目录").click()
  await atAnchor(p, "book-directory")
})

test("存储受限或损坏时不阻断阅读", async (t) => {
  const p = await open(t, "/", 390)
  await p.evaluate(() => {
    localStorage.setItem("qinghe-marks-v1", "not-json")
    localStorage.setItem("qinghe-decisions-v1", "null")
    localStorage.setItem("qinghe-last-v1", JSON.stringify({ chapter: "https://example.org" }))
  })
  await p.reload()
  await button(p, "阅读手记").click()
  assert.equal(await p.locator(".last-position,.recorded,.reader-marks a").count(), 0)
  await p.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error("blocked")
      },
    }),
  )
  await p.reload()
  await button(p, "不买").click()
  await p.getByText(/本机存储不可用/).waitFor()
  await p.locator(".book-start-reading").click()
  await p.locator("article h1").first().waitFor()
  await p.waitForURL(/preface$/)
})

test("三处再次判断均能从手记到达，结语按阅读顺序回看，清空后毕业草稿不变", async (t) => {
  const p = await open(t, "/", 390)
  const initial = '{"business":"原有毕业作业"}'
  await p.evaluate((value) => localStorage.setItem("qinghe-research-v1-guming", value), initial)
  await button(p, "信息还不够").click()
  await button(p, "完成").click()
  for (const [stage, choice] of [
    ["chapter-02", "不买"],
    ["chapter-09", "愿意买"],
    ["chapter-11", "不买"],
  ]) {
    await button(p, "阅读手记").click()
    await p.locator(".journal-steps a[href='/" + stage + "#decision-slot']").click()
    await p.waitForURL((url) => url.pathname === "/" + stage && url.hash === "#decision-slot")
    await p.locator(".decision-last").waitFor()
    await button(p, choice).click()
    await button(p, "完成").click()
    await noOverflow(p)
  }
  await p.locator(".go-next").click()
  await p.waitForURL(/conclusion$/)
  await button(p, "查看阅读手记").click()
  assert.deepEqual(await p.locator(".journal-steps .recorded strong").allTextContents(), [
    "信息还不够",
    "不买",
    "愿意买",
    "不买",
  ])
  await button(p, "清空手记").click()
  await button(p, "确认清空").click()
  assert.equal(await p.evaluate(() => localStorage.getItem("qinghe-research-v1-guming")), initial)
})

test("不依赖站外资源即可阅读分式，长插图也可以独立收藏和续读", async (t) => {
  const p = await open(t, "/chapter-01", 390)
  const fraction = p.locator(".frac-line").first()
  await fraction.waitFor({ state: "attached" })
  assert.ok(await fraction.evaluate((el) => parseFloat(getComputedStyle(el).borderBottomWidth) > 0))
  await p.locator(".go-next").click()
  await p.waitForURL(/chapter-02$/)
  const figure = p.locator("img.book-knowledge-figure").first()
  await figure.evaluate((el) => el.scrollIntoView({ behavior: "instant" }))
  const id = await figure.getAttribute("id")
  assert.ok(id)
  await lastAt(p, id)
  await button(p, "添加书签").click()
  await link(p, "青禾茶铺首页").click()
  await p.locator(".continue-book").click()
  await atAnchor(p, id)
  await button(p, "移除当前书签").waitFor()
})

test("首屏操作可见时切章和快捷键已经就绪，不预取旧版全书索引", async (t) => {
  const p = await open(t, "/")
  const ready = await p.evaluate(() => ({
    router: typeof window.spaNavigate,
    initialized: !!document.querySelector(".bar-inner"),
    oldIndex: performance
      .getEntriesByType("resource")
      .some((r) => r.name.includes("/static/contentIndex.json")),
  }))
  assert.deepEqual(ready, { router: "function", initialized: true, oldIndex: false })
  const navigation = p.waitForRequest((r) => new URL(r.url()).pathname === "/preface")
  await p.locator(".book-start-reading").click()
  assert.equal((await navigation).resourceType(), "fetch")
  await p.waitForURL(/\/preface$/)
  await p.keyboard.press("Control+k")
  await p.getByRole("textbox", { name: "搜索全书" }).waitFor()
})

test("手机上查词和读脚注后仍在原段，问句搜索先给解释再定位原文", async (t) => {
  const p = await open(t, "/chapter-02", 375)
  const position = () => p.evaluate(() => [scrollY, location.hash])
  for (const [control, content] of [
    [button(p, "解释折旧"), ".tea-example"],
    [p.locator("article a[data-footnote-ref]").first(), ".note-copy"],
  ]) {
    await control.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }))
    const before = await position()
    await control.click()
    assert.ok((await p.locator("dialog " + content).innerText()).length > 8)
    await button(p, "回到原文").click()
    assert.deepEqual(await position(), before)
  }
  await button(p, "搜索").click()
  const field = p.getByRole("textbox", { name: "搜索全书" })
  await field.fill("什么是折旧？")
  assert.match(await p.locator(".concept-reading").innerText(), /制冰机/)
  const best = p.locator("[data-reader-hit]").first()
  await best.waitFor()
  assert.ok((await best.innerText()).includes(heading))
  await field.press("Enter")
  await atAnchor(p, point)
})

test("窄屏公式保持完整，图解能缩放，长表能选行、前进和返回", async (t) => {
  const p = await open(t, "/chapter-02", 320)
  await p.evaluate(() => document.fonts.ready)
  const boxes = await p
    .locator(".katex-display")
    .evaluateAll((nodes) => nodes.map((e) => e.scrollWidth - e.clientWidth))
  assert.ok(boxes.length && boxes.every((x) => x <= 1))
  const image = p.locator("img.can-zoom").first()
  await image.scrollIntoViewIfNeeded()
  await image.evaluate((img) => img.decode())
  assert.match(await image.evaluate((img) => img.currentSrc), /diagram-\d+\.webp$/)
  await button(p, "放大看图").first().click()
  const view = p.locator(".diagram-scroll")
  await view.locator("img").evaluate((img) => img.decode())
  await button(p, "放大图解").click()
  assert.ok(await view.evaluate((el) => el.scrollWidth > el.clientWidth))
  await button(p, "适应宽度").click()
  assert.ok(await view.evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
  await button(p, "关闭查看图解").click()
  await p.goto(origin + "/appendix-b")
  await button(p, "按行读表").first().click()
  assert.ok(await button(p, "上一行").isDisabled())
  await button(p, "下一行").click()
  assert.match(await p.locator(".row-data").innerText(), /GMV[\s\S]*成交总额/)
  await p.getByLabel("选择一行").selectOption("3")
  assert.match(await p.locator(".row-data").innerText(), /EBIT/)
  await button(p, "上一行").click()
  assert.match(await p.locator(".row-data").innerText(), /毛利润/)
  await button(p, "关闭按行读表").click()
})

test("键盘可展开自测，浏览器返回恢复答案和原段，章内跳转后返回也不丢位置", async (t) => {
  const p = await open(t, "/chapter-02", 390)
  const answer = p.locator("details.answer").first()
  const summary = answer.locator("summary")
  const body = answer.locator(".fold-body")
  assert.equal(await body.isVisible(), false)
  await summary.press("Enter")
  await body.waitFor()
  await summary.evaluate((el) => el.scrollIntoView({ behavior: "instant", block: "center" }))
  const y = await p.evaluate(() => scrollY)
  assert.ok(y > 300)
  const goBack = async () => {
    await p.goBack({ waitUntil: "commit" })
    await p.waitForURL(/chapter-02$/)
    await body.waitFor()
    await p.waitForFunction((y) => Math.abs(y - scrollY) < 3, y)
  }
  await link(p, "青禾茶铺首页").click()
  await p.locator(".book-home").waitFor()
  await goBack()
  await button(p, "目录").click()
  await p.locator(".dir-top").click()
  await p.waitForFunction(() => scrollY < 2)
  await goBack()
  await summary.press("Space")
  await body.waitFor({ state: "hidden" })
})

test("可以在前言补记首次判断，第十章回看，读完一章后首页接着读下一章", async (t) => {
  const p = await open(t, "/preface", 375)
  await button(p, "信息还不够").click()
  await p.getByLabel("判断理由").fill("还没搞清楚设备多久换一次")
  await button(p, "完成").click()
  const note = p.locator("#paper-note")
  assert.match(await note.innerText(), /设备多久换/)
  await p.locator(".reader-pager").evaluate((e) => e.scrollIntoView({ behavior: "instant" }))
  await p.waitForFunction(
    () => document.querySelector("[role=progressbar]")?.getAttribute("aria-valuenow") === "100",
  )
  await link(p, "青禾茶铺首页").click()
  await p.locator(".continue-book").waitFor()
  assert.equal(await p.locator(".continue-book").getAttribute("href"), "/chapter-00")
  await p.goto(origin + "/chapter-10")
  assert.match(await note.innerText(), /设备多久换[\s\S]*信息还不够/)
  assert.equal(await note.locator("input").count(), 0)
})

test("附录示例收起时没有表头露出，模板可带走，读完不再循环回末页", async (t) => {
  const p = await open(t, "/appendix-e", 375)
  const sample = p.locator("details.example")
  const first = sample.locator("th").first()
  await first.waitFor({ state: "attached" })
  assert.ok(!(await first.isVisible()))
  await sample.locator("summary").click()
  await first.waitFor()
  await sample.locator("summary").click()
  const dl = p.waitForEvent("download")
  await link(p, "下载完整模板").click()
  const file = await dl
  assert.match(file.suggestedFilename(), /\.(?:md|markdown)$/i)
  const text = await readFile(await file.path(), "utf8")
  assert.match(text, /十年财务记录[\s\S]*可以填写的投资备忘录/)
  assert.doesNotMatch(text, /book-pagination|\]\(\.\/|^---/)
  await p.locator(".go-next").click()
  await p.locator(".book-finish").waitFor()
  assert.equal(await link(p, "写一份投资备忘录").getAttribute("href"), "/practice/#memo")
  await p.locator(".book-finish button").click()
  await p.locator(".journal").waitFor()
})
