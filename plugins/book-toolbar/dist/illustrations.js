import { mkdir, readFile } from "node:fs/promises"
import { join } from "node:path"
import sharp from "sharp"

// Photos use responsive variants. Text-heavy figures use one lossless WebP
// at the original resolution for both inline reading and the zoomed view.
const sourceRoot = new URL("../../../content/assets/", import.meta.url)
const widths = (id) => (id === "01" ? [320, 640, 1024] : [640, 1024, 1536])
const filename = (id, w) => "scene-" + id + "-" + w + ".webp"
const isDiagram = (id) => Number(id) > 7
const diagramFile = (id) => "diagram-" + id + ".webp"
function illustrations(tree) {
  const result = []
  function visit(node) {
    if (node.tagName === "img") {
      const name = decodeURIComponent(node.properties.src ?? "")
        .split("/")
        .pop()
      const id = name.match(/^(0[1-9]|1\d|20)-.+\.png$/)?.[1]
      if (id) result.push({ img: node.properties, name, id })
    }
    node.children?.forEach(visit)
  }
  visit(tree)
  return result
}
async function original(name) {
  return sharp(await readFile(new URL(encodeURIComponent(name), sourceRoot)))
}
export async function prepareIllustrations(tree) {
  for (const { img, name, id } of illustrations(tree)) {
    const { width, height } = await (await original(name)).metadata()
    Object.assign(img, {
      width,
      height,
      decoding: "async",
      loading: id === "01" ? "eager" : "lazy",
      fetchPriority: id === "01" ? "high" : "auto",
    })
    if (isDiagram(id)) {
      img.srcSet = "/static/art/" + diagramFile(id) + " 1x"
      continue
    }
    Object.assign(img, {
      srcSet: widths(id)
        .map((w) => "/static/art/" + filename(id, w) + " " + w + "w")
        .join(", "),
      sizes:
        id === "01"
          ? "(max-width: 760px) 28vw, (max-width: 1160px) 36vw, 405px"
          : "(max-width: 900px) 90vw, 720px",
    })
  }
}
export async function* emitIllustrations(root, content) {
  const folder = join(root, "static", "art")
  await mkdir(folder, { recursive: true })
  const files = new Map(
    content.flatMap(([tree]) => illustrations(tree).map(({ id, name }) => [id, name])),
  )
  for (const [id, name] of files) {
    const scene = await original(name)
    if (isDiagram(id)) {
      const out = join(folder, diagramFile(id))
      await scene.webp({ lossless: true, effort: 4 }).toFile(out)
      yield out
      continue
    }
    const paths = await Promise.all(
      widths(id).map(async (w) => {
        const out = join(folder, filename(id, w))
        await scene
          .clone()
          .resize({ width: w, withoutEnlargement: true })
          .webp({ quality: 87, effort: 4 })
          .toFile(out)
        return out
      }),
    )
    yield* paths
  }
}
