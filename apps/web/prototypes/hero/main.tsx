import { createEditorStore, createMap, Editor } from "@mindmap/editor"
import "@mindmap/editor/styles.css"
import { AppleLogo, GithubLogo, Pause, Play } from "@phosphor-icons/react/ssr"
import { StrictMode, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { createRoot } from "react-dom/client"
import "../../src/global.css"
import { createDemo, finalBounds, type Key, type Step } from "./demo"
import "./hero.css"
import "./picker.css"

const RELEASES = "https://github.com/zakiego/mindmap/releases/latest"
const REPO = "https://github.com/zakiego/mindmap"

function useDemo() {
  const [current, setCurrent] = useState<Step | null>(null)
  const [playing, setPlaying] = useState(false)
  const demo = useMemo(() => createDemo((step) => setCurrent(step)), [])
  const bounds = useMemo(() => finalBounds(), [])
  const stage = useRef<HTMLDivElement>(null)
  const wanted = useRef(true)

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      wanted.current = false
      demo.finish()
      return
    }
    const sync = (visible: boolean) => {
      if (visible && wanted.current && !document.hidden) demo.play()
      else demo.pause()
      setPlaying(demo.playing)
    }
    let inView = true
    const observer = new IntersectionObserver(([entry]) => {
      inView = !!entry?.isIntersecting
      sync(inView)
    })
    if (stage.current) observer.observe(stage.current)
    const onVisibility = () => sync(inView)
    document.addEventListener("visibilitychange", onVisibility)
    sync(true)
    return () => {
      observer.disconnect()
      document.removeEventListener("visibilitychange", onVisibility)
      demo.pause()
    }
  }, [demo])

  const toggle = () => {
    wanted.current = !demo.playing
    if (wanted.current) demo.play()
    else demo.pause()
    setPlaying(demo.playing)
  }

  return { demo, bounds, stage, current, playing, toggle }
}

function PlayToggle({ playing, onToggle }: { playing: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      className="hero-play"
      aria-label={playing ? "Pause demo" : "Play demo"}
      onClick={onToggle}
    >
      {playing ? <Pause weight="fill" aria-hidden="true" /> : <Play weight="fill" aria-hidden="true" />}
    </button>
  )
}

function Mark() {
  return (
    <svg className="hero-mark" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 12c3 0 3-6 7-6M8 12c3 0 3 6 7 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="2" y="9" width="7" height="6" rx="3" fill="currentColor" />
      <circle cx="18" cy="6" r="3" fill="currentColor" />
      <circle cx="18" cy="18" r="3" fill="currentColor" />
    </svg>
  )
}

function Header() {
  return (
    <header className="hero-header">
      <a className="hero-brand" href="/">
        <Mark />
        Mindmap
      </a>
      <nav className="hero-nav" aria-label="Site">
        <a href={REPO} className="hero-ghost">
          <GithubLogo weight="fill" aria-hidden="true" />
          GitHub
        </a>
        <a href="/app" className="hero-button hero-primary">
          Open the app
        </a>
      </nav>
    </header>
  )
}

function Actions({ align = "start" }: { align?: "start" | "center" }) {
  return (
    <div className="hero-actions" data-align={align}>
      <a href="/app" className="hero-button hero-primary">
        Open the app
      </a>
      <a href={RELEASES} className="hero-button hero-secondary">
        <AppleLogo weight="fill" aria-hidden="true" />
        Download for Mac
      </a>
      <span className="hero-also">
        <a href={RELEASES}>Windows</a>
        <span aria-hidden="true"> · </span>
        <a href={RELEASES}>Linux</a>
      </span>
    </div>
  )
}

function DemoEditor({ demo, bounds, topBar }: ReturnType<typeof useDemo> & { topBar: boolean }) {
  return (
    <div className="hero-editor" inert>
      <Editor store={demo.store} topBar={topBar} followFocus={false} viewBounds={bounds} />
    </div>
  )
}

function Stage() {
  const state = useDemo()
  return (
    <div className="hero-page" data-variant="stage">
      <Header />
      <section className="stage-hero">
        <h1 className="hero-title">A mindmap you build with your keyboard</h1>
        <p className="hero-lead">Tab adds a branch, Enter adds the next idea. Free and open source.</p>
        <Actions />
        <div className="stage-frame" ref={state.stage}>
          <span className="corner corner-tl" aria-hidden="true" />
          <span className="corner corner-tr" aria-hidden="true" />
          <div className="stage-dots" aria-hidden="true" />
          <div className="stage-window">
            <DemoEditor {...state} topBar />
          </div>
          <PlayToggle playing={state.playing} onToggle={state.toggle} />
        </div>
      </section>
    </div>
  )
}

function TryIt() {
  const state = useDemo()
  const [trying, setTrying] = useState(false)
  const own = useMemo(() => createEditorStore(createMap("", "")), [])
  return (
    <div className="hero-page" data-variant="try">
      <Header />
      <section className="try-hero">
        <div className="try-copy">
          <h1 className="hero-title">A mindmap you build with your keyboard</h1>
          <p className="hero-lead">Tab adds a branch, Enter adds the next idea. Free and open source.</p>
          <Actions />
        </div>
        <div className="try-card" ref={state.stage}>
          <div className="stage-dots" aria-hidden="true" />
          {trying ? (
            <div className="hero-editor">
              <Editor store={own} topBar={false} />
            </div>
          ) : (
            <>
              <DemoEditor {...state} topBar={false} />
              <div className="try-bar">
                <button
                  type="button"
                  className="hero-button hero-secondary"
                  onClick={() => {
                    state.demo.pause()
                    setTrying(true)
                  }}
                >
                  Try it here
                </button>
                <PlayToggle playing={state.playing} onToggle={state.toggle} />
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  )
}

const KEYS: Key[] = ["Tab", "Enter", "←", "→", "Space"]

function Keys() {
  const state = useDemo()
  const active = state.current?.key
  return (
    <div className="hero-page" data-variant="keys">
      <Header />
      <section className="keys-hero">
        <h1 className="hero-title">A mindmap you build with your keyboard</h1>
        <p className="hero-lead">Tab adds a branch, Enter adds the next idea. Free and open source.</p>
        <Actions align="center" />
        <div className="keys-stage" ref={state.stage}>
          <div className="keys-grid" aria-hidden="true" />
          <span className="keys-ring" aria-hidden="true" />
          <DemoEditor {...state} topBar={false} />
          <div className="keys-row" aria-hidden="true">
            {KEYS.map((key) => (
              <kbd key={key} data-active={active === key ? "" : undefined} data-wide={key.length > 1 ? "" : undefined}>
                {key}
              </kbd>
            ))}
          </div>
          <p className="keys-caption" aria-hidden="true">
            {state.current?.caption ?? "Start with one idea"}
          </p>
          <PlayToggle playing={state.playing} onToggle={state.toggle} />
        </div>
      </section>
    </div>
  )
}

const variants = [
  { name: "Stage", render: () => <Stage /> },
  { name: "Try it", render: () => <TryIt /> },
  { name: "Keys", render: () => <Keys /> },
]

function initialIndex() {
  const requested = Number.parseInt(new URLSearchParams(location.search).get("v") ?? "", 10)
  return requested >= 1 && requested <= variants.length ? requested - 1 : 0
}

function Harness() {
  const [current, setCurrent] = useState(initialIndex)
  const [mount, setMount] = useState(0)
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
      else if (e.key === "r" || e.key === "R") setMount((m) => m + 1)
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [])

  return (
    <>
      <div key={`${current}-${mount}`}>{variants[current]!.render()}</div>
      <nav className="proto-picker" aria-label="Prototype variants" data-ready={ready ? "" : undefined}>
        <span className="proto-picker-highlight" aria-hidden="true" ref={highlight} />
        {variants.map((variant, i) => (
          <button
            key={variant.name}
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
        <span className="proto-picker-divider" aria-hidden="true" />
        <button
          type="button"
          className="proto-picker-item proto-picker-replay"
          aria-label="Replay animation (R)"
          onClick={() => setMount((m) => m + 1)}
        >
          ↻
        </button>
      </nav>
    </>
  )
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Harness />
  </StrictMode>,
)
