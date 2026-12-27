import { build } from "esbuild"
import { basename, join } from "node:path"
import { writeFile, copyFile, readFile } from "node:fs/promises"

import { emitMathAssets } from "../../book-toolbar/dist/math-assets.js"
import { emitIllustrations } from "../../book-toolbar/dist/illustrations.js"
import { writeReaderIndex } from "../../book-toolbar/dist/search-index.js"

// Ship both the public lesson index and an isolated exercise entry, without analytics or comments.
export const BookPractice = () => ({
  name: "BookPractice",
  async *emit({ argv }, content) {
    yield await writeReaderIndex(argv.output, content)
    // Derive the downloadable worksheet from the same source as the public appendix.
    // Quartz rewrites .md links as pages. Use the long extension to keep this
    // a direct file download even without JavaScript.
    const template = join(argv.output, "static", "qinghe-research.markdown")
    const source = await readFile(join(argv.directory, "appendix-e.md"), "utf8")
    await writeFile(
      template,
      source
        .replace(/^---\n[\s\S]*?\n---\n/, "")
        .replace(/<nav class="book-pagination"[\s\S]*$/, "")
        .replace(/\]\(\.\//g, "](https://qinghe.taoweng.site/")
        .trim() + "\n",
    )
    yield template
    yield* emitIllustrations(argv.output, content)
    yield* emitMathAssets(argv.output)
    const iconLicense = join(argv.output, "static", "lucide-license.txt")
    await copyFile("node_modules/lucide-preact/LICENSE", iconLicense)
    yield iconLicense
    const outdir = join(argv.output, "practice")
    const result = await build({
      entryPoints: ["plugins/book-practice/src/main.tsx"],
      outdir,
      entryNames: "[name]-[hash]",
      target: "es2020",
      jsx: "automatic",
      jsxImportSource: "preact",
      bundle: true,
      format: "esm",
      minify: true,
      metafile: true,
    })
    const files = Object.keys(result.metafile.outputs)
    for (const file of files) yield file
    const asset = (ext) => "/practice/" + basename(files.find((f) => f.endsWith(ext)))
    const page = join(outdir, "index.html")
    await writeFile(
      page,
      `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="theme-color" content="#f7f3e9">
  <title>动手练习｜用一家奶茶店学会股票投资</title>
  <meta name="description" content="模拟青禾茶铺的单店经营，复算三种情景的每股价值，再打开真实年报，写下你的投资备忘录。">
  <meta name="referrer" content="no-referrer">
  <link rel="icon" href="/favicon.ico">
  <link rel="stylesheet" href="${asset(".css")}">
</head>
<body>
  <div id="practice"></div><noscript><p class="notice">动手练习需要 JavaScript，也可以<a href="/">返回全书目录</a>阅读正文。</p></noscript>
  <script type="module" src="${asset(".js")}"></script>
</body>
</html>`,
    )
    yield page
  },
  async *partialEmit() {},
})
export default BookPractice
