import { render } from "preact"
import { useEffect, useState } from "preact/hooks"
import { Artwork } from "./Artwork"
import { Memo } from "./Memo"
import { Pricing } from "./Pricing"
import { Store } from "./Store"
import { ArrowLeft, Leaf } from "lucide-preact"
import { Origin, route, type Page } from "./route"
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
function App() {
  const [{ page, from, suffix }, navigate] = useState(() => route(location.hash))
  const info = pages[page]
  useEffect(() => {
    const change = () => {
      navigate(route(location.hash))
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
    <Origin.Provider value={from}>
      <header>
        <div class="wrap">
          <a class="brand" href="/" aria-label="青禾茶铺首页">
            <span>
              <Leaf size={21} strokeWidth={1.7} aria-hidden="true" />
            </span>
            青禾茶铺
          </a>
          <nav aria-label="动手练习">
            {(Object.keys(pages) as Page[]).map((id, index) => (
              <a href={"#" + id + suffix} key={id} aria-current={page === id ? "page" : undefined}>
                <i>0{index + 1}</i>
                {pages[id].nav}
              </a>
            ))}
          </nav>
          <a class="back" href={from ? from.chapter.url + "#book-practice" : "/#book-directory"}>
            <ArrowLeft aria-hidden="true" size={17} />
            {from ? "返回" + from.chapter.name : "全书目录"}
          </a>
        </div>
      </header>
      <main class="wrap">
        <div class="hero">
          <div>
            <div class="kicker">
              {from ? "来自" + from.chapter.name : "动手练习"} <span /> {info.meta}
            </div>
            <h1 tabIndex={-1}>{info.heading}</h1>
            <p>{info.question}</p>
            {page === "valuation" && (
              <small class="scope">六年后的连锁店使用独立假设，不带入单店试算。</small>
            )}
            {page === "memo" && (
              <small class="scope">草稿只保存在当前浏览器，换设备前请先导出。</small>
            )}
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
    </Origin.Provider>
  )
}
render(<App />, document.getElementById("practice")!)
