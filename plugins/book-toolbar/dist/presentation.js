import { Latex } from "@quartz-community/latex"
import { mathResources } from "./math-assets.js"
import { prepareIllustrations } from "./illustrations.js"
import manifest from "../../../book.manifest.json" with { type: "json" }

const element = (tagName, properties, children) => ({
  type: "element",
  tagName,
  properties,
  children,
})
const text = (value) => ({ type: "text", value })
const contentText = (node) =>
  node.type === "text" ? node.value : (node.children ?? []).map(contentText).join("")
const hasClass = (node, name) => node.properties?.className?.includes(name)
const find = (node, predicate) =>
  predicate(node) ? node : node.children?.map((child) => find(child, predicate)).find(Boolean)

function markRevisionNotice(tree, book) {
  const firstHeading = tree.children.findIndex((node) => node.tagName === "h1")
  const notice = tree.children.slice(firstHeading + 1).find((node) => node.type === "element")
  const title = notice && find(notice, (node) => hasClass(node, "callout-title-inner"))
  if (
    notice?.properties?.dataCallout === "warning" &&
    contentText(title ?? notice).trim() === book.revisionNotice
  ) {
    notice.properties.className = [...(notice.properties.className ?? []), "book-revision-notice"]
  }
}

function chapterSlug(heading) {
  if (heading.tagName !== "h2") return null
  const link = find(
    heading,
    (node) => node.tagName === "a" && node.properties?.href && node.properties?.role !== "anchor",
  )
  return link?.properties.href.replace(/^(?:\.\/|\/)/, "").replace(/(?:\.html)?(?:#.*)?$/, "")
}

const activities = [
  {
    id: "shop",
    number: "01",
    title: "经营模拟器",
    question: "少卖一成，一年还能留下多少钱？",
    chapters: ["chapter-01", "chapter-02", "chapter-06", "chapter-07", "appendix-a"],
  },
  {
    id: "valuation",
    number: "02",
    title: "估值计算器",
    question: "青禾每股 30 元，贵不贵？",
    chapters: ["chapter-09", "chapter-10", "appendix-c"],
  },
  {
    id: "memo",
    number: "03",
    title: "真实公司毕业作业",
    question: "读一份年报，写下投资判断。",
    chapters: ["chapter-11", "conclusion", "appendix-e"],
  },
]
function practiceLinks(items, from = "") {
  return element(
    "nav",
    { id: "book-practice", className: ["book-practice"], ariaLabel: "动手练习" },
    items.map(({ id, number, title, question }) =>
      element(
        "a",
        {
          href: "./practice/#" + id + (from ? "--" + from : ""),
          dataRouterIgnore: "",
          className: ["practice-link"],
        },
        [
          element("span", { className: ["practice-number"] }, [text(number)]),
          element("span", { className: ["practice-title"] }, [
            element("strong", {}, [text(title)]),
            element("small", {}, [text(question)]),
          ]),
          element("span", { ariaHidden: "true" }, [text("→")]),
        ],
      ),
    ),
  )
}

// Keep the spoken MathML and source annotation unchanged. Only group KaTeX's
// visual bases so narrow lines prefer a break after the first equals sign.
function groupFormulas(node) {
  if (!hasClass(node, "katex-html")) {
    node.children?.forEach(groupFormulas)
    return
  }
  const lines = [[]]
  for (const base of node.children) {
    const gap =
      base.children?.findIndex(
        (c) => hasClass(c, "mspace") && /margin-right:\s*2em/.test(c.properties.style),
      ) ?? -1
    if (gap < 0) lines.at(-1).push(base)
    else {
      lines.at(-1).push({ ...base, children: base.children.slice(0, gap) })
      lines.push([{ ...base, children: base.children.slice(gap + 1) }])
    }
  }
  node.children = lines.map((parts) => {
    const first = parts[0]
    const children =
      parts.length > 1 && first.children?.some((c) => hasClass(c, "mrel"))
        ? [first, element("span", { className: ["math-rest"] }, parts.slice(1))]
        : parts
    return element("span", { className: ["math-line"] }, children)
  })
}

// Native disclosure keeps the answer out of the accessibility tree until
// requested, and still works when a reader has disabled JavaScript.
function prepareFold(block) {
  if (!hasClass(block, "is-collapsible") || !block.properties?.dataCallout) return
  const label = find(block, (n) => hasClass(n, "callout-title-inner"))
  const body = find(block, (n) => hasClass(n, "callout-content"))
  if (!label || !body) return
  block.tagName = "details"
  if (!hasClass(block, "is-collapsed")) block.properties.open = true
  block.properties.className = ["reading-fold", block.properties.dataCallout]
  block.children = [
    element("summary", {}, [
      element("span", {}, [text(contentText(label).trim())]),
      element("span", { className: ["fold-cue"], ariaHidden: "true" }, []),
    ]),
    element("div", { className: ["fold-body"] }, body.children),
  ]
}

function readingExtras(blocks, slug) {
  const insert = (line, id) => {
    const i = blocks.findIndex((b) => b.tagName === "p" && contentText(b).includes(line))
    if (i >= 0) blocks.splice(i + 1, 0, element("div", { id, className: ["decision-slot"] }, []))
  }
  if (slug === "preface") insert("把这张纸留到第10章", "paper-note")
  if (slug === "chapter-10") insert("现在拿出前言里那张纸", "paper-note")
  if (slug === "appendix-e") {
    const i = blocks.findIndex((b) => b.tagName === "table")
    if (i >= 0)
      blocks.splice(
        i,
        0,
        element(
          "nav",
          { id: "book-practice", className: ["template-tools"], ariaLabel: "使用模板" },
          [
            element("a", { href: "./practice/#memo--appendix-e", dataRouterIgnore: "" }, [
              text("在线写简版备忘录"),
            ]),
            element(
              "a",
              {
                href: "./static/qinghe-research.markdown",
                download: "青禾茶铺-投资备忘录模板.md",
                dataRouterIgnore: "",
              },
              [text("下载完整模板")],
            ),
          ],
        ),
      )
  }
}

/** Rearrange existing HAST nodes, so prose, links, images and anchor IDs survive intact. */
export function presentBook(tree, slug, book = manifest) {
  if (tree.children.some((node) => hasClass(node, "book-home"))) return
  markRevisionNotice(tree, book)
  if (slug !== "index") {
    const oldNav = tree.children.find((node) => hasClass(node, "book-pagination"))
    if (!oldNav || hasClass(oldNav, "reader-pager")) return
    const pages = book.entries.filter((e) => e.status === "published" && e.id !== "home")
    const position = pages.findIndex((page) => page.id === slug)
    if (position < 0) return
    const revision = tree.children.find((n) => hasClass(n, "book-revision-notice"))
    const footnotes = tree.children.find((n) => hasClass(n, "footnotes"))
    if (footnotes) {
      const label = find(footnotes, (n) => n.properties?.id === "footnote-label")
      if (label?.children[0]?.type === "text") label.children[0].value = "脚注"
    }
    tree.children = tree.children.filter((n) => n !== oldNav && n !== revision && n !== footnotes)
    const heading = tree.children.find((n) => n.tagName === "h1")
    if (heading) {
      const name = pages[position].label.split("：")[0]
      heading.properties.className = [
        ...(heading.properties.className ?? []),
        "reader-chapter-title",
      ]
      const first = heading.children[0]
      if (first?.type === "text" && first.value.startsWith(name + "：")) {
        const body = first.value.slice(name.length + 1)
        heading.children.splice(
          0,
          1,
          element("span", { className: ["chapter-ordinal"] }, [text(name)]),
          ...body
            .split(/(\d+(?:\.\d+)?(?:万元?|元|%|家))/g)
            .filter(Boolean)
            .map((chunk) =>
              /^\d+(?:\.\d+)?(?:万元?|元|%|家)$/.test(chunk)
                ? element("span", { className: ["unit-pair"] }, [text(chunk)])
                : text(chunk),
            ),
        )
      }
    }
    let index = 0,
      figure = 0,
      formula = 0
    for (const block of tree.children) {
      if (block.tagName === "img" || hasClass(block, "katex-display")) {
        block.properties.id ||=
          block.tagName === "img" ? "book-figure-" + ++figure : "book-formula-" + ++formula
        block.properties.dataReadBlock = ""
        continue
      }
      if (
        !["p", "blockquote", "ul", "ol", "table", "pre", "h1", "h2", "h3", "h4"].includes(
          block.tagName,
        )
      )
        continue
      block.properties.id ||= "book-p-" + ++index
      block.properties.dataReadBlock = ""
      prepareFold(block)
    }
    readingExtras(tree.children, slug)
    const actions = []
    const selected = activities.filter((item) => item.chapters.includes(slug))
    if (selected.length && !tree.children.some((n) => n.properties?.id === "book-practice"))
      actions.push(practiceLinks(selected, slug))
    if (["chapter-02", "chapter-09", "chapter-11", "conclusion"].includes(slug))
      actions.push(element("div", { id: "decision-slot", className: ["decision-slot"] }, []))
    const notesIndex = tree.children.findIndex(
      (node) =>
        /^h[23]$/.test(node.tagName) &&
        /^(注释与资料|注释及资料|注释与来源|资料来源)/.test(contentText(node)),
    )
    tree.children.splice(notesIndex < 0 ? tree.children.length : notesIndex, 0, ...actions)
    if (footnotes) {
      const label = find(footnotes, (n) => n.properties?.id === "footnote-label")
      if (label) {
        label.tagName = "summary"
        label.properties.className = ["notes-label"]
        label.children = [text("脚注与原始链接")]
        footnotes.tagName = "details"
        footnotes.properties.className = ["footnotes", "source-notes"]
        footnotes.children = [label, ...footnotes.children.filter((n) => n !== label)]
      }
      tree.children.push(footnotes)
    }
    if (revision)
      tree.children.push(
        element("details", { className: ["reader-version"] }, [
          element("summary", {}, [text("版本说明")]),
          revision,
        ]),
      )
    const prev = pages[position - 1],
      next = pages[position + 1]
    const links = []
    if (prev)
      links.push(
        element(
          "a",
          { className: ["go-back"], href: "." + prev.url, ariaLabel: "上一页 · " + prev.label },
          [text("← " + prev.label.split("：")[0])],
        ),
      )
    links.push(
      element("a", { className: ["to-list"], href: "./#book-directory" }, [text("全书目录")]),
    )
    if (next)
      links.push(
        element("a", { className: ["go-next"], href: "." + next.url }, [
          element("small", {}, [text("继续阅读 · " + next.label.split("：")[0])]),
          element("strong", {}, [text(next.label.split("：").slice(1).join("：") || next.label)]),
          element("span", { ariaHidden: "true" }, [text("→")]),
        ]),
      )
    else
      links.push(
        element("a", { className: ["go-next"], href: "./" }, [
          element("strong", {}, [text("读完全书，回到首页")]),
          element("span", { ariaHidden: "true" }, [text("→")]),
        ]),
      )
    tree.children.push(
      element(
        "nav",
        { className: ["book-pagination", "reader-pager"], ariaLabel: "章节导航" },
        links,
      ),
    )
    return
  }

  const entries = book.entries.filter(
    (entry) => entry.status === "published" && entry.id !== "home",
  )
  const bySlug = new Map(entries.map((entry) => [entry.url.slice(1), entry]))
  const records = new Map()
  const partNotes = new Map()
  const introduction = []
  let current = null
  let pendingPart = []
  for (const node of tree.children) {
    const entry = bySlug.get(chapterSlug(node))
    if (entry) {
      if (records.has(entry.id)) throw new Error(`首页目录重复章节：${entry.id}`)
      current = { heading: node, body: [] }
      records.set(entry.id, current)
      if (pendingPart.length) {
        partNotes.set(entry.part, [...(partNotes.get(entry.part) ?? []), ...pendingPart])
        pendingPart = []
      }
    } else if (current && node.tagName === "h1") {
      node.tagName = "p"
      node.properties.className = [...(node.properties.className ?? []), "book-part-description"]
      pendingPart.push(node)
    } else if (pendingPart.length) {
      pendingPart.push(node)
    } else if (current) {
      current.body.push(node)
    } else {
      introduction.push(node)
    }
  }
  for (const entry of entries) {
    if (!records.has(entry.id)) throw new Error(`首页目录缺少公开章节：${entry.id}`)
  }

  const title = introduction.find((node) => node.tagName === "h1")
  const subtitle = introduction.find(
    (node) => node.tagName === "blockquote" && !hasClass(node, "callout"),
  )
  const coverIndex = introduction.findIndex((node) =>
    find(node, (child) => child.tagName === "img"),
  )
  if (!title || !subtitle || coverIndex === -1) throw new Error("首页缺少书名、副标题或封面")
  const cover = introduction[coverIndex]
  const caption = introduction.slice(coverIndex + 1).find((node) => node.type === "element")
  const coverCaption =
    caption?.tagName === "p" && caption.children.some((node) => node.tagName === "em")
      ? caption
      : null
  const notice = introduction.find((node) => hasClass(node, "book-revision-notice"))
  subtitle.tagName = "div"
  subtitle.properties.className = ["book-home-subtitle"]
  const used = new Set([title, subtitle, cover, coverCaption, notice])
  const question = introduction.find(
    (node) => node.tagName === "p" && contentText(node).includes("80万元"),
  )
  if (question) {
    used.add(question)
    question.properties.className = ["book-question"]
  }
  const remaining = introduction.filter((node) => !used.has(node))
  const story = title.children.find((n) => n.type === "text")
  if (story && story.value.includes("奶茶店")) {
    title.children.splice(
      title.children.indexOf(story),
      1,
      element("span", { className: ["visually-hidden"] }, [story]),
      element("span", { ariaHidden: "true" }, [
        text("用一家奶茶店"),
        element("br", {}, []),
        text("学会股票投资"),
      ]),
    )
  }
  const groups = new Map()
  for (const entry of entries) {
    if (!groups.has(entry.part)) groups.set(entry.part, [])
    const record = records.get(entry.id)
    record.heading.tagName = "h3"
    groups
      .get(entry.part)
      .push(
        element("div", { className: ["book-directory-item"], dataChapter: entry.id }, [
          record.heading,
          element("details", { className: ["book-outline"] }, [
            element("summary", { ariaLabel: `${entry.label}：本章纲要` }, [text("本章纲要")]),
            element("div", { className: ["book-outline-body"] }, record.body),
          ]),
        ]),
      )
  }
  const firstPage = entries.find((entry) => entry.id === "preface") ?? entries[0]
  const startLabel = firstPage.id === "preface" ? "从前言开始" : "开始阅读"
  const hero = element("section", { className: ["book-home-hero"], ariaLabel: "本书导读" }, [
    element("div", { className: ["book-home-copy"] }, [
      element("p", { className: ["book-home-eyebrow"] }, [text("投资入门  /  互动读本")]),
      title,
      subtitle,
      ...(question ? [question] : []),
      element("div", { id: "decision-slot", className: ["decision-slot"] }, []),
      element("div", { id: "resume-slot" }, []),
      element("nav", { className: ["book-home-actions"], ariaLabel: "开始阅读" }, [
        element("a", { href: `.${firstPage.url}`, className: ["book-start-reading"] }, [
          text(startLabel),
        ]),
        element("a", { href: "#book-directory", className: ["book-browse-directory"] }, [
          text("浏览目录"),
        ]),
        element("a", { href: "#book-practice", className: ["book-practice-jump"] }, [
          text("动手练习"),
        ]),
      ]),
    ]),
    element("figure", { className: ["book-home-cover"] }, [
      cover,
      ...(coverCaption
        ? [element("figcaption", { className: ["visually-hidden"] }, coverCaption.children)]
        : []),
    ]),
  ])
  const directory = element(
    "section",
    { id: "book-directory", className: ["book-directory"], ariaLabel: "全书目录" },
    [
      element("h2", {}, [text("全书目录")]),
      ...[...groups].map(([part, chapters]) =>
        element(
          "section",
          {
            className: ["book-directory-part"],
            ariaLabel: part === "前置" ? "开始阅读" : part === "收束" ? "回顾" : part,
          },
          [
            element("div", { className: ["book-part-heading"] }, [
              element("h2", {}, [
                text(
                  part === "前置"
                    ? "开始阅读"
                    : part === "收束"
                      ? "全书回顾"
                      : part.replace("：", " · "),
                ),
              ]),
            ]),
            ...(partNotes.get(part) ?? []),
            ...chapters,
          ],
        ),
      ),
      ...pendingPart,
    ],
  )
  tree.children = [
    element("div", { className: ["book-home"] }, [
      hero,
      element("div", { className: ["home-library"] }, [
        element("aside", { className: ["home-desk"], ariaLabel: "练习与导读" }, [
          element("h2", {}, [text("动手练习")]),
          practiceLinks(activities),
          element("div", { className: ["book-home-introduction"] }, [
            element("h3", {}, [text("怎么读这本书")]),
            ...remaining,
            ...(notice ? [notice] : []),
          ]),
        ]),
        directory,
      ]),
    ]),
  ]
}

// Keep amounts and their units together without changing the original text or its anchors.
function formatParagraphs(node) {
  if (!node.children) return
  if (hasClass(node, "book-part-description")) {
    const first = node.children[0]
    if (first?.type === "text")
      first.value = first.value.replace(/^第[一二三四五六七八九十]+部分\s+/, "")
  }
  if (
    ["p", "em", "strong", "td", "th", "h2", "h3", "h4"].includes(node.tagName) &&
    !hasClass(node, "book-part-description")
  ) {
    const re = /(\d+(?:\.\d+)?(?:万[元股家单]?|亿元?|元|%|％|家|股|年))/g
    node.children = node.children.flatMap((child) => {
      if (child.type !== "text") {
        if (["strong", "em"].includes(child.tagName)) formatParagraphs(child)
        return [child]
      }
      const parts = child.value.split(re)
      if (parts.length === 1) return [child]
      return parts.map((s, i) =>
        i % 2 ? element("span", { className: ["unit-pair"] }, [text(s)]) : text(s),
      )
    })
    return
  }
  if (!["code", "pre", "svg", "math"].includes(node.tagName))
    node.children.forEach(formatParagraphs)
}

export const BookPresentation = () => {
  const math = Latex({ renderEngine: "katex", katexOptions: { output: "htmlAndMathml" } })
  return {
    name: "BookPresentation",
    markdownPlugins: math.markdownPlugins,
    externalResources: mathResources,
    htmlPlugins(ctx) {
      return [
        ...math.htmlPlugins(ctx),
        () => async (tree, file) => {
          presentBook(tree, file.data.slug)
          groupFormulas(tree)
          if (file.data.slug === "index" && file.data.frontmatter)
            file.data.frontmatter.title = manifest.title
          await prepareIllustrations(tree)
          formatParagraphs(tree)
        },
      ]
    },
  }
}
