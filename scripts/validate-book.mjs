import fs from "node:fs/promises"
import path from "node:path"
import process from "node:process"
import { fileURLToPath } from "node:url"
import YAML from "yaml"
import { commentPath } from "../plugins/book-comments/src/paths.js"

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const contentRoot = path.join(projectRoot, "content")
const publicRoot = path.join(projectRoot, "public")
const manifest = JSON.parse(await fs.readFile(path.join(projectRoot, "book.manifest.json"), "utf8"))
const published = manifest.entries.filter((entry) => entry.status === "published")
const failures = []
const config = YAML.parse(await fs.readFile(path.join(projectRoot, "quartz.config.yaml"), "utf8"))
const commentsPlugin = config.plugins.find((plugin) => plugin.source === "@qinghe/book-comments")

function assert(condition, message) {
  if (!condition) failures.push(message)
}

async function walk(directory) {
  const entries = await fs.readdir(directory, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const absolute = path.join(directory, entry.name)
    if (entry.isDirectory()) files.push(...(await walk(absolute)))
    else files.push(absolute)
  }
  return files
}

const markdownPaths = published.map((entry) => path.join(contentRoot, entry.output))
const markdown = await Promise.all(markdownPaths.map((file) => fs.readFile(file, "utf8")))
const combined = markdown.join("\n")
const imageFiles = (await fs.readdir(path.join(contentRoot, "assets"))).filter((name) =>
  /\.(png|jpe?g|webp|gif|svg)$/i.test(name),
)

const references = new Set(
  [...combined.matchAll(/(?:\]\(|src=")assets\/([^)"]+)/g)].map((match) => decodeURI(match[1])),
)
const snapshot = JSON.parse(await fs.readFile(path.join(contentRoot, "book.snapshot.json"), "utf8"))
assert(markdown.length === published.length, "内容快照数量必须与 manifest 一致")
assert(snapshot.pageCount === published.length, "快照页数记录过期")
assert(snapshot.imageCount === references.size, "快照图片数量与实际引用不同")
assert(imageFiles.length === references.size, "资源目录数量与实际引用不同")
for (const name of references) assert(imageFiles.includes(name), `缺失图片：${name}`)
assert(
  JSON.stringify([...references].sort()) === JSON.stringify(snapshot.imageFiles),
  "图片清单与引用不一致",
)
assert(
  (combined.match(/内容持续修订中/g) ?? []).length === published.length,
  "每篇公开页都应显示修订提示",
)
assert(/\[\^[^\]]+\]:/.test(combined), "应保留脚注")
assert(/^\|.+\|$/m.test(combined), "应保留表格")
assert(/\$\$[\s\S]+?\$\$/.test(combined), "应保留块级公式")
assert(/> \[![^\]]+\]-/.test(combined), "应保留可折叠 callout")
assert(!/!\[\]\(/.test(combined), "所有公开图片都必须有替代文本")
assert(!/\[\[[^\]]+\]\]/.test(combined), "同步快照中不应残留未处理的 Obsidian 内链")

const forbidden = [
  { pattern: /\/Users\//, label: "本机绝对路径" },
  { pattern: /资料\//, label: "资料目录" },
  { pattern: /source_notes/, label: "source_notes" },
  { pattern: /\d+\s+第[^\n|]*案例核验/, label: "案例核验文件名" },
  { pattern: /\.xlsx\b/i, label: "Excel 文件名" },
]
for (const item of forbidden) {
  assert(!item.pattern.test(combined), `公开 Markdown 出现禁止内容：${item.label}`)
}

for (const [index, entry] of published.entries()) {
  const page = markdown[index]
  assert(
    entry.output === (entry.url === "/" ? "index.md" : `${entry.url.slice(1)}.md`),
    `${entry.id} 的输出文件与稳定 URL 不一致`,
  )
  if (entry.id !== "home") {
    assert(page.includes('class="book-pagination"'), `${entry.output} 缺少章节导航`)
    assert(page.includes("返回完整目录"), `${entry.output} 缺少返回目录链接`)
    const next = published[index + 1]
    if (next)
      assert(page.includes(`href="./${next.url.slice(1)}"`), `${entry.output} 下一页排序错误`)
    else assert(page.includes("全书读毕 · 回到目录"), "末页应返回目录")
  }
}

const homeMarkdown = markdown[published.findIndex((entry) => entry.id === "home")]
for (const entry of manifest.entries.filter((candidate) => candidate.status === "coming-soon")) {
  assert(
    homeMarkdown.includes(`${entry.label}（即将补充）`),
    `首页目录缺少 manifest 中的待补内容：${entry.label}`,
  )
}

try {
  const publicFiles = await walk(publicRoot)
  const readableTextFiles = publicFiles.filter((file) =>
    /\.(html|json|xml|js|css|txt|markdown)$/i.test(file),
  )
  const publicText = (
    await Promise.all(readableTextFiles.map((file) => fs.readFile(file, "utf8")))
  ).join("\n")
  for (const item of forbidden) {
    assert(!item.pattern.test(publicText), `构建产物出现禁止内容：${item.label}`)
  }
  assert(publicText.includes("一杯奶茶，是怎样变成一门生意"), "中文全文搜索索引缺少第一章")
  assert(/id="[^\"]+"/.test(publicText), "构建页面缺少目录锚点")
  assert(publicText.includes('class="book-toolbar__leaf"'), "构建页面缺少纸本主题品牌栏")
  assert(publicText.includes('class="book-reading-meter"'), "构建页面缺少阅读进度组件")
  assert(!publicText.includes('data-book-theme-choice="research"'), "构建页面不应残留研究主题")
  const passages = JSON.parse(
    await fs.readFile(path.join(publicRoot, "static", "reader-index.json"), "utf8"),
  )
  assert(
    passages.some(
      (row) => row.chapter === "chapter-02" && row.heading.includes("折旧为什么加回来"),
    ),
    "读本索引缺少第二章的折旧小节",
  )
  assert(
    new Set(passages.map((row) => row.chapter)).size === published.length - 1,
    "章内搜索索引需要覆盖全书",
  )
  const byChapter = Map.groupBy(passages, (row) => row.chapter)
  const output = new Set(
    publicFiles.map((file) => path.relative(publicRoot, file).split(path.sep).join("/")),
  )
  const mathStyles = await fs.readFile(path.join(publicRoot, "static/katex/katex.min.css"), "utf8")
  for (const [, font] of mathStyles.matchAll(/url\(["']?(fonts\/[^"')]+)["']?\)/g)) {
    assert(output.has("static/katex/" + font), "本地公式字体缺失 " + font)
  }
  assert(output.has("static/katex/copy-tex.min.js"), "缺少本地公式复制脚本")

  for (const entry of published) {
    const htmlName = entry.id === "home" ? "index.html" : `${entry.id}.html`
    const htmlPath = path.join(publicRoot, htmlName)
    const stat = await fs.stat(htmlPath)
    assert(stat.size > 10_000, `${htmlName} 不是完整内容页或发生了重定向循环`)
    const html = await fs.readFile(htmlPath, "utf8")
    assert(
      !/<hr\b[^>]*>\s*<nav\b[^>]*class="book-(?:pagination|practice)"/i.test(html),
      `${htmlName} 章末导航前存在多余的分隔线`,
    )
    assert(
      html.includes("/static/katex/katex.min.css") && !html.includes("cdn.jsdelivr.net/npm/katex"),
      htmlName + " 应使用本地公式样式",
    )
    for (const [, variants] of html.matchAll(/<img [^>]*srcset="([^"]+)"/g)) {
      for (const variant of variants.split(",")) {
        const url = variant.trim().split(" ")[0].replace(/^\//, "")
        if (url.startsWith("static/art/"))
          assert(output.has(url), htmlName + " 缺少响应式插画 " + url)
      }
    }
    if (entry.id !== "home") {
      assert(html.includes('class="book-pagination reader-pager"'), `${htmlName} 缺少阅读翻页导航`)
      for (const row of byChapter.get(entry.id) ?? [])
        assert(html.includes(`id="${row.anchor}"`), `${htmlName} 的搜索位置未找到 ${row.anchor}`)
      if (html.includes('id="book-practice"'))
        assert(html.includes(`--${entry.id}"`), `${htmlName} 练习缺少来源`)
    }
    const keys = [...html.matchAll(/data-comment-path="([^"]+)"/g)].map((match) => match[1])
    const commentsEnabled = commentsPlugin && commentsPlugin.enabled !== false
    const expected = commentsEnabled
      ? [commentPath(manifest.entries, entry.id, commentsPlugin.options.pathPrefix)].filter(Boolean)
      : []
    assert(
      JSON.stringify(keys) === JSON.stringify(expected),
      `${htmlName} 评论标识缺失、重复或归属错误`,
    )
    if (expected.length) {
      const pageUrl = new URL(
        entry.url.replace(/^\//, ""),
        `https://${config.configuration.baseUrl.replace(/\/$/, "")}/`,
      ).href
      assert(html.includes(`data-page-url="${pageUrl}"`), `${htmlName} 评论通知应使用正式章节网址`)
      assert(
        html.indexOf('class="book-pagination ') < html.indexOf('class="book-comments"'),
        `${htmlName} 评论区应位于章节导航之后`,
      )
    }
  }

  if (commentsPlugin && commentsPlugin.enabled !== false) {
    const asset = await fs.stat(
      path.join(publicRoot, "static/twikoo/twikoo-1.6.44-qinghe.2.min.js"),
    )
    assert(asset.size > 100_000, "Twikoo 同域浏览器资源缺失")
  }
  const notFound = await fs.readFile(path.join(publicRoot, "404.html"), "utf8")
  assert(!notFound.includes("data-comment-path="), "404 不应显示评论区")

  for (const htmlPath of publicFiles.filter((file) => file.endsWith(".html"))) {
    const html = await fs.readFile(htmlPath, "utf8")
    const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((match) => match[1])
    for (const href of hrefs) {
      if (/^(?:https?:|mailto:|tel:|javascript:|#)/.test(href)) continue
      let withoutQuery = decodeURI(href.split(/[?#]/, 1)[0])
      const sitePrefix = "/qinghe-investing-book"
      if (withoutQuery.startsWith(sitePrefix)) withoutQuery = withoutQuery.slice(sitePrefix.length)
      const resolved = withoutQuery.startsWith("/")
        ? path.join(publicRoot, withoutQuery.slice(1))
        : path.resolve(path.dirname(htmlPath), withoutQuery || ".")
      const candidates = [resolved, `${resolved}.html`, path.join(resolved, "index.html")]
      const exists = await Promise.all(
        candidates.map(async (candidate) => {
          try {
            await fs.access(candidate)
            return true
          } catch {
            return false
          }
        }),
      )
      assert(exists.some(Boolean), `${path.basename(htmlPath)} 存在断链：${href}`)
    }
  }
} catch (error) {
  if (error?.code !== "ENOENT" || error.path !== publicRoot) throw error
  console.warn("public/ 尚未生成，已跳过构建产物检查。")
}

if (failures.length > 0) {
  console.error(failures.map((failure) => `- ${failure}`).join("\n"))
  process.exitCode = 1
} else {
  console.log("书站内容与构建产物验证通过。")
}
