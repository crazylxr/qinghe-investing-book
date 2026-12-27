import { copyFile, mkdir, readdir } from "node:fs/promises"
import { createRequire } from "node:module"
import { dirname, join } from "node:path"

const folder = "static/katex"
export const mathResources = () => ({
  css: [{ content: "/" + folder + "/katex.min.css" }],
  js: [
    { src: "/" + folder + "/copy-tex.min.js", loadTime: "afterDOMReady", contentType: "external" },
  ],
})

// The Quartz renderer ships its own KaTeX engine. Keep these local assets
// pinned to the same version so a CDN outage cannot change fraction layout.
export async function* emitMathAssets(output) {
  const require = createRequire(import.meta.url)
  const root = dirname(require.resolve("katex/package.json"))
  const out = join(output, folder)
  await mkdir(join(out, "fonts"), { recursive: true })
  const assets = [
    ["LICENSE", "LICENSE.txt"],
    ["dist/katex.min.css", "katex.min.css"],
    ["dist/contrib/copy-tex.min.js", "copy-tex.min.js"],
  ]
  for (const file of await readdir(join(root, "dist/fonts")))
    assets.push(["dist/fonts/" + file, "fonts/" + file])
  const paths = await Promise.all(
    assets.map(async ([src, to]) => {
      const path = join(out, to)
      await copyFile(join(root, src), path)
      return path
    }),
  )
  yield* paths
}
