import { jsx, jsxs } from "preact/jsx-runtime"
import { buildSync } from "esbuild"
import { fileURLToPath } from "node:url"
import manifest from "../../../book.manifest.json" with { type: "json" }

// A small static header keeps the entire book and directory navigable without scripts.
function BookToolbarComponent({ fileData }) {
  return jsxs("div", {
    id: "reader-ui",
    "data-page": fileData.slug,
    children: [
      jsxs("header", {
        class: "book-toolbar",
        children: [
          jsx("a", { class: "book-toolbar__leaf", href: "./", children: "青禾茶铺" }),
          jsx("span", { class: "static-book-name", children: manifest.title }),
          jsx("a", { href: "./#book-directory", children: "全书目录" }),
        ],
      }),
      jsx("div", { class: "book-reading-meter", "aria-hidden": "true" }),
    ],
  })
}
let client
Object.defineProperty(BookToolbarComponent, "afterDOMLoaded", {
  get() {
    return (client ??= buildSync({
      entryPoints: [fileURLToPath(new URL("../src/reader.tsx", import.meta.url))],
      bundle: true,
      jsx: "automatic",
      jsxImportSource: "preact",
      target: "es2020",
      minify: true,
      write: false,
      format: "iife",
      legalComments: "inline",
    }).outputFiles[0].text)
  },
})
export const BookToolbar = () => BookToolbarComponent
