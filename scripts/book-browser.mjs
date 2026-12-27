import assert from "node:assert/strict"
import { after, before } from "node:test"
import { once } from "node:events"
import http from "node:http"
import { fileURLToPath } from "node:url"
import { chromium } from "playwright"
import handler from "serve-handler"

export let origin
let browser, server
before(async () => {
  browser = await chromium.launch({ channel: "chrome", headless: true })
  if (process.env.QINGHE_TEST_ORIGIN) {
    origin = new URL(process.env.QINGHE_TEST_ORIGIN).origin
    return
  }
  const root = fileURLToPath(new URL("../public/", import.meta.url))
  server = http.createServer((req, res) => handler(req, res, { public: root, cleanUrls: true }))
  server.listen(0, "127.0.0.1")
  await once(server, "listening")
  origin = "http://127.0.0.1:" + server.address().port
})
after(async () => {
  await browser?.close()
  server?.close()
})
export async function open(t, url, width = 1366) {
  const page = await browser.newPage({ viewport: { width, height: 860 } })
  page.setDefaultTimeout(10000)
  const errors = []
  page.on("pageerror", (e) => errors.push(e.message))
  await page.route("**/*", (r) => {
    const url = new URL(r.request().url())
    if (url.origin === origin && ["GET", "HEAD"].includes(r.request().method())) return r.continue()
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
