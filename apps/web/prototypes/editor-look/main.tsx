import { createEditorStore, Editor, type EdgeAnchor } from "@mindmap/editor"
import "@mindmap/editor/styles.css"
import { StrictMode, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { createRoot } from "react-dom/client"
import "../../src/global.css"
import "./looks.css"
import "./picker.css"
import { buildSample } from "./sample"

const variants: { name: string; look: string; edgeAnchor: EdgeAnchor }[] = [
  { name: "Cards", look: "cards", edgeAnchor: "middle" },
  { name: "Outline", look: "outline", edgeAnchor: "bottom" },
  { name: "Branches", look: "branches", edgeAnchor: "middle" },
]

function initialIndex() {
  const requested = Number.parseInt(new URLSearchParams(location.search).get("v") ?? "", 10)
  return requested >= 1 && requested <= variants.length ? requested - 1 : 0
}

function Variant({ index }: { index: number }) {
  const variant = variants[index]!
  const store = useMemo(() => {
    const { map, selected } = buildSample()
    const s = createEditorStore(map)
    s.getState().select(selected)
    return s
  }, [])
  return (
    <div data-look={variant.look}>
      <div className="harness-bar">Launch plan</div>
      <div className="harness-stage">
        <Editor store={store} edgeAnchor={variant.edgeAnchor} />
      </div>
    </div>
  )
}

function Harness() {
  const [current, setCurrent] = useState(initialIndex)
  const [ready, setReady] = useState(false)
  const items = useRef<(HTMLButtonElement | null)[]>([])
  const highlight = useRef<HTMLSpanElement>(null)

  const move = () => {
    const el = items.current[current]
    if (!el || !highlight.current) return
    highlight.current.style.width = `${el.offsetWidth}px`
    highlight.current.style.transform = `translateX(${el.offsetLeft}px)`
  }

  useLayoutEffect(move, [current])
  useEffect(() => {
    addEventListener("resize", move)
    return () => removeEventListener("resize", move)
  })
  useEffect(() => {
    const url = new URL(location.href)
    url.searchParams.set("v", String(current + 1))
    history.replaceState(null, "", url)
  }, [current])
  useEffect(() => {
    requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)))
  }, [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (target.closest("[data-slot=mindmap-canvas]")) return
      const num = Number.parseInt(e.key, 10)
      if (num >= 1 && num <= variants.length) setCurrent(num - 1)
      else if (e.key === "ArrowRight") setCurrent((c) => (c + 1) % variants.length)
      else if (e.key === "ArrowLeft") setCurrent((c) => (c - 1 + variants.length) % variants.length)
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [])

  return (
    <>
      <Variant key={current} index={current} />
      <nav className="proto-picker" aria-label="Prototype variants" data-ready={ready ? "" : undefined}>
        <span className="proto-picker-highlight" aria-hidden="true" ref={highlight} />
        {variants.map((variant, i) => (
          <button
            key={variant.look}
            type="button"
            ref={(el) => {
              items.current[i] = el
            }}
            className="proto-picker-item"
            data-active={i === current ? "" : undefined}
            aria-current={i === current ? "true" : undefined}
            onClick={() => setCurrent(i)}
          >
            {variant.name}
          </button>
        ))}
      </nav>
    </>
  )
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Harness />
  </StrictMode>,
)
