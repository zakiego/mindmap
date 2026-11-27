import { type CanvasRect, createViewport, css, definePrimitive, live, type Viewport } from "@ui-sdk/core"

type CanvasOptions = {
  bounds?: CanvasRect
  focus?: CanvasRect
  defaultViewport?: Viewport
}

const FIT_PADDING = 64
const MIN_READABLE_ZOOM = 0.4
const FOCUS_ZOOM = 0.8

const canvas = definePrimitive({
  name: "mindmap-canvas",
  options: { bounds: "value", focus: "value", defaultViewport: "value" },
  state: (options: CanvasOptions) => ({
    viewport: options.defaultViewport ?? { x: 0, y: 0, zoom: 1 },
  }),
  live: ["viewport"],
  api: (context) => {
    let moved = false
    const viewport = createViewport(context, {
      key: "viewport",
      surface: () => context.element("root"),
      minZoom: () => 0.1,
      maxZoom: () => 3,
      set: (value, details) => {
        if (details.reason !== "imperative" && details.reason !== "focus-in") moved = true
        context.store.set({ viewport: value })
        return true
      },
    })
    const fit = (event?: Event) => {
      const { bounds, focus } = context.options()
      if (!bounds) return false
      const surface = context.element("root")
      const padding = Math.min(FIT_PADDING, (surface?.clientWidth ?? 1000) * 0.06)
      viewport.fit(bounds, { padding, maxZoom: 1 }, { reason: "imperative", event })
      if (focus && surface && viewport.get().zoom < MIN_READABLE_ZOOM) {
        const x = (focus.left + focus.right) / 2
        const y = (focus.top + focus.bottom) / 2
        viewport.setViewport(
          {
            zoom: FOCUS_ZOOM,
            x: surface.clientWidth / 2 - x * FOCUS_ZOOM,
            y: surface.clientHeight / 2 - y * FOCUS_ZOOM,
          },
          { reason: "imperative", event },
        )
      }
      moved = false
      return true
    }
    return {
      viewport,
      fit,
      zoomIn: () => viewport.zoomBy(1.2),
      zoomOut: () => viewport.zoomBy(1 / 1.2),
      reveal: (rect: CanvasRect) => viewport.reveal(rect, { padding: 48 }, { reason: "focus-in" }),
      refitIfUntouched: () => {
        if (!moved) fit()
      },
    }
  },
  slots: (slot) => ({
    root: slot({
      role: "group",
      attrs: () => ({
        "aria-roledescription": "canvas",
        "aria-keyshortcuts": "0 = -",
        tabindex: "0",
        style: css({ position: "relative", overflow: "clip", "touch-action": "none" }),
      }),
      bind: (el, { api }) => {
        let last = `${el.clientWidth}x${el.clientHeight}`
        const observer = new ResizeObserver(() => {
          const size = `${el.clientWidth}x${el.clientHeight}`
          if (size === last) return
          last = size
          api.refitIfUntouched()
        })
        observer.observe(el)
        return () => observer.disconnect()
      },
      on: {
        wheel: (event, { api }) => api.viewport.wheel(event as WheelEvent),
        pointerdown: (event, { el, api }) => {
          if (event.target === el) api.viewport.pointerdown(event as PointerEvent)
        },
        keydown: (event, { el, api }) => {
          const key = event as KeyboardEvent
          if (key.target !== el || key.altKey || key.ctrlKey || key.metaKey) return
          if (key.key === "0") {
            key.preventDefault()
            api.fit(key)
            return
          }
          api.viewport.keydown(key)
        },
      },
    }),
    pane: slot({
      attrs: () => ({
        style: css({
          position: "absolute",
          inset: "0",
          overflow: "scroll",
          "scrollbar-width": "none",
          "touch-action": "none",
          "pointer-events": "none",
        }),
      }),
      bind: (el, { api }) => api.viewport.bindFindable(el),
    }),
    world: slot({
      attrs: () => ({
        style: css({ position: "absolute", left: "0", top: "0", "pointer-events": "auto" }),
      }),
      live: live((state, { api }) => ({ style: api.viewport.style(state) })),
    }),
  }),
  agent: { actions: ["fit", "zoomIn", "zoomOut"] },
})

export { canvas, FIT_PADDING }
export type { CanvasOptions }
