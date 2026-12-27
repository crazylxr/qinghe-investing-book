import { render } from "preact"
import { useEffect, useState } from "preact/hooks"
import { Artwork } from "./Artwork"
import { Memo } from "./Memo"
import { Pricing } from "./Pricing"
import { Store } from "./Store"
import { Icon } from "./common"
import "./practice.css"

const pages = {
  shop: {
    nav: "经营模拟",
    heading: "奶茶店经营模拟器",
    meta: "2024 年 · 青禾单店",
    question: "如果订单少了一成，这家店一年能留下多少钱？",
  },
  valuation: {
    nav: "估值计算",
    heading: "每股估值计算器",
    meta: "2030 年末 · 青禾连锁",
    question: "同一家公司，要求的回报变了，每股还值多少钱？",
  },
  memo: {
    nav: "毕业作业",
    heading: "写一份投资备忘录",
    meta: "真实公司 · 独立研究",
    question: "打开一份真实年报，找到证据，再写下什么会让你改变主意。",
  },
}
type Page = keyof typeof pages
const current = (): Page =>
  location.hash === "#valuation" ? "valuation" : location.hash === "#memo" ? "memo" : "shop"
function App() {
  const [page, setPage] = useState(current)
  const info = pages[page]
  useEffect(() => {
    const change = () => {
      setPage(current())
      window.scrollTo(0, 0)
      requestAnimationFrame(() => document.querySelector("h1")?.focus({ preventScroll: true }))
    }
    window.addEventListener("hashchange", change)
    return () => window.removeEventListener("hashchange", change)
  }, [])
  useEffect(() => {
    document.title = info.heading + "｜用一家奶茶店学会股票投资"
  }, [info])
  return (
    <>
      <header>
        <div class="wrap">
          <a class="brand" href="/">
            <span>叶</span>用一家奶茶店学会股票投资
          </a>
          <nav aria-label="动手练习">
            {(Object.keys(pages) as Page[]).map((id, index) => (
              <a href={"#" + id} key={id} aria-current={page === id ? "page" : undefined}>
                <i>0{index + 1}</i>
                {pages[id].nav}
              </a>
            ))}
          </nav>
          <a class="back" href="/#book-directory">
            <Icon name="book" />
            全书目录
          </a>
        </div>
      </header>
      <main class="wrap">
        <div class="hero">
          <div>
            <div class="kicker">
              动手练习 <span /> {info.meta}
            </div>
            <h1 tabIndex={-1}>{info.heading}</h1>
            <p>{info.question}</p>
          </div>
          <Artwork page={page} />
        </div>
        <div hidden={page !== "shop"}>
          <Store />
        </div>
        <div hidden={page !== "valuation"}>
          <Pricing />
        </div>
        <div hidden={page !== "memo"}>
          <Memo />
        </div>
      </main>
      <footer class="wrap">
        《用一家奶茶店学会股票投资》{" "}
        <span>教学练习，青禾为虚构案例。所有试算均不构成投资建议。</span>
      </footer>
    </>
  )
}
render(<App />, document.getElementById("practice")!)
