"use client"

// The hero visual: a real editor building a map while the keys light up.
// Ported from apps/web/src/landing/landing.tsx, which still serves the old
// landing page until mindmap.zakiego.com moves to this site.
import { Editor } from "@mindmap/editor"
import { Pause, Play } from "@phosphor-icons/react/ssr"
import { Button } from "@ui-sdk/react/button"
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { createDemo, finalBounds, type Key, type Step } from "./demo"

const NARROW = 640
const KEYS: Key[] = ["Tab", "Enter", "←", "→", "Space"]

function useDemo() {
  const [step, setStep] = useState<{ step: Step | null; index: number }>({ step: null, index: -1 })
  const [playing, setPlaying] = useState(true)
  const [fading, setFading] = useState(false)
  const [finished, setFinished] = useState(false)
  const [narrow, setNarrow] = useState(false)
  const demo = useMemo(
    () => createDemo((next, index) => setStep({ step: next, index }), setFading),
    [],
  )
  const bounds = useMemo(() => finalBounds(narrow ? 0.15 : 0), [narrow])
  const stage = useRef<HTMLElement>(null)
  const wanted = useRef(true)

  useLayoutEffect(() => {
    const el = stage.current
    if (!el) return
    const measure = () => setNarrow(el.clientWidth < NARROW)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      wanted.current = false
      demo.finish()
      setFinished(true)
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
    setFinished(false)
    if (wanted.current) demo.play()
    else demo.pause()
    setPlaying(demo.playing)
  }

  return { demo, bounds, stage, ...step, playing, fading, finished, toggle }
}

export function KeysStage() {
  const { demo, bounds, stage, step, index, playing, fading, finished, toggle } = useDemo()
  const caption = step?.caption ?? (finished ? "Built with Tab, Enter, the arrows and Space" : "Start with one idea")
  return (
    <figure className="keys-stage stage" ref={stage}>
      <div className="keys-grid" aria-hidden="true" />
      <span className="keys-ring" aria-hidden="true" />
      <div className="keys-editor" inert data-fading={fading ? "" : undefined}>
        <Editor store={demo.store} topBar={false} followFocus={false} viewBounds={bounds} />
      </div>
      <div className="keys-row" aria-hidden="true">
        {KEYS.map((key) => {
          const active = step?.key === key
          return (
            <kbd key={active ? `${key}-${index}` : key} data-active={active ? "" : undefined}>
              {key}
            </kbd>
          )
        })}
      </div>
      <figcaption className="keys-caption">{caption}</figcaption>
      <Button className="keys-play" aria-label={playing ? "Pause demo" : "Play demo"} onClick={toggle}>
        {playing ? <Pause weight="fill" aria-hidden="true" /> : <Play weight="fill" aria-hidden="true" />}
      </Button>
    </figure>
  )
}
