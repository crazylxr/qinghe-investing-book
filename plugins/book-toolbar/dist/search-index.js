import { writeFile, mkdir } from "node:fs/promises"
import { join } from "node:path"
import manifest from "../../../book.manifest.json" with { type: "json" }

const chapters = manifest.entries.filter((e) => e.status === "published" && e.id !== "home")

function plain(node) {
  if (node.type === "text") return node.value
  if (node.tagName === "img") return node.properties?.alt ?? ""
  if (
    node.properties?.role === "anchor" ||
    node.properties?.ariaHidden === "true" ||
    node.tagName === "svg" ||
    node.tagName === "annotation"
  )
    return ""
  const gap = ["tr", "table", "ul", "ol", "thead", "tbody"].includes(node.tagName) ? " " : ""
  return (node.children ?? []).map(plain).join(gap)
}

// Build the index strictly from rendered, public reading blocks, never from user data.
export function indexChapter(tree, entry) {
  const rows = []
  let heading = entry.label,
    section
  function visit(node) {
    if (node.properties?.dataReadBlock !== undefined) {
      const anchor = node.properties.id
      const value = plain(node).replace(/\s+/g, " ").trim()
      if (/^h[1-4]$/.test(node.tagName)) {
        heading = node.tagName === "h1" ? entry.label : value
        section = { chapter: entry.id, heading, anchor, text: "" }
        rows.push(section)
      } else if (value) {
        if (section && !section.text) section.text = value.slice(0, 100)
        rows.push({ chapter: entry.id, heading, anchor, text: value })
      }
      return
    }
    for (const child of node.children ?? []) visit(child)
  }
  visit(tree)
  return rows
}

export async function writeReaderIndex(output, content) {
  const entries = []
  for (const page of chapters) {
    const row = content.find(([, file]) => file.data.slug === page.id)
    if (!row) continue
    entries.push(...indexChapter(row[0], page))
  }
  const target = join(output, "static", "reader-index.json")
  await mkdir(join(output, "static"), { recursive: true })
  await writeFile(target, JSON.stringify(entries))
  return target
}
