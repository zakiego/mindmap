import { Editor } from "@mindmap/editor"
import {
  AppleLogo,
  FloppyDisk,
  GithubLogo,
  Keyboard,
  LinuxLogo,
  Pause,
  Play,
  WindowsLogo,
} from "@phosphor-icons/react/ssr"
import type { Icon } from "@phosphor-icons/react"
import { Button } from "@ui-sdk/react/button"
import { Fragment, useEffect, useMemo, useRef, useState } from "react"
import { createDemo, finalBounds, type Key, type Step } from "./demo"

const RELEASES = "https://github.com/zakiego/mindmap/releases/latest"
const REPO = "https://github.com/zakiego/mindmap"
const KEYS: Key[] = ["Tab", "Enter", "←", "→", "Space"]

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
    let inView = true
    const sync = () => {
      if (inView && wanted.current && !document.hidden) demo.play()
      else demo.pause()
      setPlaying(demo.playing)
    }
    const observer = new IntersectionObserver(([entry]) => {
      inView = !!entry?.isIntersecting
      sync()
    })
    if (stage.current) observer.observe(stage.current)
    document.addEventListener("visibilitychange", sync)
    sync()
    return () => {
      observer.disconnect()
      document.removeEventListener("visibilitychange", sync)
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

function Mark() {
  return (
    <svg className="landing-mark" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M8 12c3 0 3-6 7-6M8 12c3 0 3 6 7 6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <rect x="2" y="9" width="7" height="6" rx="3" fill="currentColor" />
      <circle cx="18" cy="6" r="3" fill="currentColor" />
      <circle cx="18" cy="18" r="3" fill="currentColor" />
    </svg>
  )
}

function Header() {
  return (
    <header className="landing-header">
      <a className="landing-brand" href="/">
        <Mark />
        Mindmap
      </a>
      <nav className="landing-nav" aria-label="Site">
        <a href={REPO} className="landing-button landing-ghost">
          <GithubLogo weight="fill" aria-hidden="true" />
          GitHub
        </a>
        <a href="/app" className="landing-button landing-primary">
          Open the app
        </a>
      </nav>
    </header>
  )
}

function Title() {
  const groups = ["A mindmap", "you build", "with your keyboard"]
  return (
    <h1 id="hero-title" className="landing-title">
      {groups.map((group, index) => (
        <Fragment key={group}>
          {index > 0 && " "}
          <span className="landing-title-group" style={{ animationDelay: `${index * 40}ms` }}>
            {group}
          </span>
        </Fragment>
      ))}
    </h1>
  )
}

function Hero() {
  const { demo, bounds, stage, current, playing, toggle } = useDemo()
  return (
    <section className="landing-hero" aria-labelledby="hero-title">
      <Title />
      <p className="landing-lead">Tab adds a branch, Enter adds the next idea. Free and open source.</p>
      <div className="landing-actions">
        <a href="/app" className="landing-button landing-primary">
          Open the app
        </a>
        <a href={RELEASES} className="landing-button landing-secondary">
          <AppleLogo weight="fill" aria-hidden="true" />
          Download for Mac
        </a>
        <span className="landing-also">
          <a href={RELEASES}>Windows</a>
          <span aria-hidden="true"> · </span>
          <a href={RELEASES}>Linux</a>
        </span>
      </div>
      <figure className="keys-stage" ref={stage}>
        <div className="keys-grid" aria-hidden="true" />
        <span className="keys-ring" aria-hidden="true" />
        <div className="keys-editor" inert>
          <Editor store={demo.store} topBar={false} followFocus={false} viewBounds={bounds} />
        </div>
        <div className="keys-row" aria-hidden="true">
          {KEYS.map((key) => (
            <kbd key={key} data-active={current?.key === key ? "" : undefined}>
              {key}
            </kbd>
          ))}
        </div>
        <figcaption className="keys-caption">{current?.caption ?? "Start with one idea"}</figcaption>
        <Button className="keys-play" aria-label={playing ? "Pause demo" : "Play demo"} onClick={toggle}>
          {playing ? <Pause weight="fill" aria-hidden="true" /> : <Play weight="fill" aria-hidden="true" />}
        </Button>
      </figure>
    </section>
  )
}

const PRINCIPLES: { icon: Icon; title: string; text: string }[] = [
  { icon: Keyboard, title: "One key per move", text: "Tab, Enter and the arrows do it all." },
  { icon: FloppyDisk, title: "It saves itself", text: "Maps stay in your browser or on your disk." },
  { icon: GithubLogo, title: "Free and open", text: "MIT licensed. Fork it, change it, ship it." },
]

function Principles() {
  return (
    <section className="landing-principles" aria-label="Why Mindmap">
      {PRINCIPLES.map(({ icon: IconComponent, title, text }) => (
        <div key={title} className="landing-principle">
          <IconComponent weight="fill" aria-hidden="true" />
          <h2>{title}</h2>
          <p>{text}</p>
        </div>
      ))}
    </section>
  )
}

const PLATFORMS: { icon: Icon; label: string }[] = [
  { icon: AppleLogo, label: "macOS" },
  { icon: WindowsLogo, label: "Windows" },
  { icon: LinuxLogo, label: "Linux" },
]

function Desktop() {
  return (
    <section className="landing-desktop" aria-labelledby="desktop-title">
      <div>
        <h2 id="desktop-title">On your desktop too</h2>
        <p>Your maps as .mindmap files, with Open, Save and recent files.</p>
      </div>
      <div className="landing-downloads">
        {PLATFORMS.map(({ icon: IconComponent, label }) => (
          <a key={label} href={RELEASES} className="landing-button landing-secondary">
            <IconComponent weight="fill" aria-hidden="true" />
            {label}
          </a>
        ))}
        <p className="landing-note">Not signed yet: on a Mac, right-click the app and choose Open.</p>
      </div>
    </section>
  )
}

function Closing() {
  return (
    <section className="landing-closing" aria-labelledby="closing-title">
      <h2 id="closing-title">Start your first map</h2>
      <div className="landing-actions">
        <a href="/app" className="landing-button landing-primary landing-large">
          Open the app
        </a>
        <a href={REPO} className="landing-button landing-secondary landing-large">
          View on GitHub
        </a>
      </div>
    </section>
  )
}

function Footer() {
  return (
    <footer className="landing-footer">
      <span className="landing-brand">
        <Mark />
        Mindmap
      </span>
      <span>
        <a href={REPO}>GitHub</a>
        <span aria-hidden="true"> · </span>
        <a href={`${REPO}/blob/main/LICENSE`}>MIT license</a>
      </span>
    </footer>
  )
}

function Landing() {
  return (
    <div className="landing">
      <Header />
      <main>
        <Hero />
        <Principles />
        <Desktop />
        <Closing />
      </main>
      <Footer />
    </div>
  )
}

export { Landing }
