import { createContext } from "preact"
import { practiceOrigin } from "../../book-toolbar/src/book"

export type Page = "shop" | "valuation" | "memo"
export const Origin = createContext<ReturnType<typeof practiceOrigin>>(null)

// Use a local chapter id, never a URL supplied by the reader. A direct link
// without a chapter stays on the standalone three-exercise path.
export function route(hash: string) {
  const match = /^#(shop|valuation|memo)(?:--([a-z0-9-]+))?$/.exec(hash)
  const page = (match?.[1] ?? "shop") as Page
  const from = practiceOrigin(match?.[2] ?? null)
  return { page, from, suffix: from ? "--" + from.chapter.id : "" }
}
