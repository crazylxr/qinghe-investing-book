import assert from "node:assert/strict"
import test, { after, before } from "node:test"
import { once } from "node:events"
import http from "node:http"
import { fileURLToPath } from "node:url"
import { chromium } from "playwright"
import handler from "serve-handler"

let origin, browser, server
before(async () => {
  const root = fileURLToPath(new URL("../../../public/", import.meta.url))
  server = http.createServer((req, res) => handler(req, res, { public: root, cleanUrls: true }))
  server.listen(0, "127.0.0.1")
  await once(server, "listening")
  origin = "http://127.0.0.1:" + server.address().port
  browser = await chromium.launch({ channel: "chrome", headless: true })
})
after(async () => {
  await browser?.close()
  server?.close()
})
async function open(t, url, width = 1366) {
  const page = await browser.newPage({ viewport: { width, height: 860 } })
  page.setDefaultTimeout(10000)
  const errors = []
  page.on("pageerror", (e) => errors.push(e.message))
  await page.route("**/*", (r) => {
    const url = new URL(r.request().url())
    if (url.origin === origin) return r.continue()
    // Paging past the chapter footer can start Twikoo. Serve its read-only calls locally.
    if (url.pathname === "/.netlify/functions/twikoo") {
      const event = r.request().postDataJSON()?.event
      if (event === "GET_CONFIG" || event === "COMMENT_GET") {
        const data = event === "GET_CONFIG" ? { VERSION: "1.6.44", SHOW_EMOTION: "false" } : []
        return r.fulfill({
          headers: { "access-control-allow-origin": "*" },
          json: { data, count: 0, more: false },
        })
      }
    }
    return r.abort()
  })
  t.after(async () => {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    await page.close()
    assert.deepEqual(errors, [])
    assert.ok(overflow <= 1, "No horizontal page overflow")
  })
  await page.goto(origin + url, { waitUntil: "domcontentloaded" })
  return page
}
test("读者从静态目录直达单店，改变销量，看到年度现金与开店缺口并复原", async (t) => {
  const p = await open(t, "/")
  const links = p.locator("article a[data-router-ignore][href*='practice/']")
  assert.equal(await links.count(), 3)
  await links.first().click()
  await p.getByRole("heading", { name: "奶茶店经营模拟器" }).waitFor()
  const result = p.getByRole("region", { name: "年度经营结果" })
  assert.match(await result.innerText(), /7\.12/)
  const orders = p.getByRole("spinbutton", { name: "年订单量" })
  await orders.fill("7.2")
  await orders.press("Enter")
  assert.match(await result.innerText(), /0\.88/)
  await p.getByRole("button", { name: "重置", exact: true }).click()
  await p.getByRole("checkbox", { name: /筹备新店/ }).check()
  assert.match(await result.innerText(), /[−-]2\.88/)
  await p.getByRole("button", { name: "重置", exact: true }).click()
  assert.match(await result.innerText(), /7\.12/)
})

test("从第 10 章打开估值，改折现率、长期增长、报价与路径，检查约束和明细", async (t) => {
  const p = await open(t, "/chapter-10", 390)
  await p.locator("article a[data-router-ignore][href*='#valuation']").click()
  const result = p.getByRole("region", { name: "估值结果" })
  await result.waitFor()
  assert.match(await result.innerText(), /35\.02/)
  const set = async (name, value) => {
    const field = p.getByRole("spinbutton", { name, exact: true })
    await field.fill(value)
    await field.press("Enter")
  }
  await set("折现率", "10")
  assert.match(await result.innerText(), /29\.02/)
  await set("市场报价", "45")
  assert.match(await result.innerText(), /29\.02/)
  await set("长期增长率", "5")
  await set("折现率", "5")
  assert.match(await result.innerText(), /低于折现率/)
  assert.doesNotMatch(await p.locator("body").innerText(), /Infinity|NaN|29\.02/)
  await p.getByRole("button", { name: "乐观", exact: true }).click()
  assert.match(await result.innerText(), /61\.51/)
  await p.getByRole("button", { name: "悲观", exact: true }).click()
  assert.match(await result.innerText(), /20\.53/)
  await p.getByRole("button", { name: "重置", exact: true }).click()
  await p.getByText("逐年现金流与估值明细").click()
  assert.match(await p.locator("main").innerText(), /9,976\.34/)
  await p.getByText("增长与折现率敏感性表").click()
  await p.getByRole("button", { name: "增长 3%，折现率 10%，每股 29.02 元" }).click()
  assert.match(await result.innerText(), /29\.02/)
})

test("读者能独立完成毕业作业，重载和切换公司保留草稿，导出后可清除", async (t) => {
  const p = await open(t, "/practice/#memo", 390)
  const button = (name) => p.getByRole("button", { name, exact: true })
  const field = (name) => p.getByLabel(name, { exact: true })
  await p.getByRole("heading", { name: "写一份投资备忘录" }).waitFor()
  const remote = []
  p.on("request", (r) => {
    if (!r.url().startsWith(origin) && !r.url().startsWith("blob:")) remote.push(r.url())
  })
  assert.ok(
    (await p.getByRole("link", { name: /打开古茗/ }).getAttribute("href")).includes("hkexnews.hk"),
  )
  await field("本期经营活动现金流量净额").fill("1,566,391")
  await field("本期购置物业、厂房和设备支出").fill("(449,095)")
  await button("核对取数").click()
  await p.getByText(/扣税前/).waitFor()
  await field("本期经营活动现金流量净额").fill("1320566")
  await button("核对取数").click()
  await p
    .getByText(/871,471/)
    .first()
    .waitFor()
  await button("星巴克").click()
  assert.equal(await field("本期经营活动现金流量净额").inputValue(), "")
  await button("古茗控股").click()
  await p.reload()
  assert.equal(await field("本期经营活动现金流量净额").inputValue(), "1320566")
  await button("写下判断").click()
  await field("这家公司靠什么赚钱？").fill("用供货和服务获取收入")
  await field("最有力的证据").fill("核对报告分部收入")
  await field("利润和现金之间，还差什么？").fill("再核对租约和负债")
  await field("最强的反证").fill("新店影响老店")
  await field("估值、报价与假设").fill("尚待确认维持投入，不估价")
  await field("当前判断").selectOption("列入观察")
  await field("什么情况会让你改变决定？").fill("同店收入连续两季下降则复查")
  await field("为什么这样决定？").fill("现金尚有其他用途，需要跟踪")
  await field("下次复核").fill("年报发布时复查")
  await button("预览备忘录").click()
  await p.getByRole("heading", { name: "古茗控股 · 投资备忘录", exact: true }).waitFor()
  const download = p.waitForEvent("download")
  await button("下载 Markdown").click()
  const file = await download
  assert.match(file.suggestedFilename(), /\.md$/)
  const content = await (await import("node:fs/promises")).readFile(await file.path(), "utf8")
  assert.match(content, /871,471/)
  assert.match(content, /用供货和服务获取收入/)
  assert.match(content, /现金尚有其他用途，需要跟踪/)
  assert.match(content, /hkexnews/)
  assert.doesNotMatch(content, /草稿|待填|星巴克/)
  await button("清除本份草稿").click()
  await button("确认清除").click()
  await p.reload()
  assert.equal(await field("本期经营活动现金流量净额").inputValue(), "")
  assert.deepEqual(remote, [])
})

test("小屏首页可跳到练习，正文内切章后仍能打开正确的工具", async (t) => {
  const p = await open(t, "/", 375)
  await p.getByRole("link", { name: "动手练习", exact: true }).click()
  await p.waitForURL(/#book-practice$/)
  await p.waitForFunction(() => {
    const box = document.getElementById("book-practice")?.getBoundingClientRect()
    return box && box.top >= 64 && box.top <= 182 && box.bottom <= innerHeight
  })
  await p.locator(".book-directory a[href='./chapter-01']").first().click()
  await p.waitForURL(/chapter-01$/)
  await p.locator(".book-pagination a[href$='/chapter-02']").click()
  await p.waitForURL(/chapter-02$/)
  await p.locator("article .book-practice a").click()
  await p.getByRole("heading", { name: "奶茶店经营模拟器" }).waitFor()
  await p.getByRole("link", { name: /估值计算/ }).click()
  await p.getByRole("button", { name: "悲观", exact: true }).click()
  await p.goBack({ waitUntil: "commit" })
  await p.getByRole("heading", { name: "奶茶店经营模拟器" }).waitFor()
  await p.goForward({ waitUntil: "commit" })
  await p.getByRole("region", { name: "估值结果" }).waitFor()
  assert.match(await p.getByRole("region", { name: "估值结果" }).innerText(), /20\.53/)
})

test("存储被禁用时，说明风险并允许自选公司完成本次记录", async (t) => {
  const p = await open(t, "/practice/#memo", 320)
  await p.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new Error("storage disabled")
      },
    }),
  )
  await p.reload()
  await p.getByText(/本机存储不可用/).waitFor()
  const button = (name) => p.getByRole("button", { name, exact: true })
  await button("自选公司").click()
  await p.getByLabel("公司名称", { exact: true }).pressSequentially("Example Store")
  await p.getByLabel("本期经营活动现金流量净额").fill("0.0")
  await p.getByLabel("本期购置物业、厂房和设备支出").fill("3")
  await button("检查格式").click()
  await button("写下判断").click()
  await p.getByLabel("这家公司靠什么赚钱？").fill("测试文字 <b>保留原意</b>")
  await button("预览备忘录").click()
  const result = await p.locator(".memo-preview").innerText()
  assert.match(result, /Example Store/)
  assert.match(result, /自选公司，取数需自行核验/)
  assert.match(result, /<b>保留原意<\/b>/)
  assert.match(result, /草稿/)
  await p.getByRole("link", { name: /经营模拟/ }).click()
  await p.getByRole("link", { name: /毕业作业/ }).click()
  await p.locator(".memo-preview").waitFor()
  assert.equal(await p.locator(".memo-preview").innerText(), result)
})
