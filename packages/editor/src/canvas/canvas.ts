import { type CanvasRect, createViewport, css, definePrimitive, live, type Viewport } from "@ui-sdk/core"

type CanvasOptions = {
  bounds?: CanvasRect
  defaultViewport?: Viewport
}

const FIT_PADDING = 64

const canvas = definePrimitive({
  name: "mindmap-canvas",
  options: { bounds: "value", defaultViewport: "value" },
  state: (options: CanvasOptions) => ({
    viewport: options.defaultViewport ?? { x: 0, y: 0, zoom: 1 },
  }),
  live: ["viewport"],
  api: (context) => {
    const viewport = createViewport(context, {
      key: "viewport",
      surface: () => context.element("root"),
      minZoom: () => 0.1,
      maxZoom: () => 3,
    })
    const fit = (event?: Event) => {
      const bounds = context.options().bounds
      if (!bounds) return false
      return viewport.fit(bounds, { padding: FIT_PADDING, maxZoom: 1 }, { reason: "imperative", event })
    }
    return {
      viewport,
      fit,
      zoomIn: () => viewport.zoomBy(1.2),
      zoomOut: () => viewport.zoomBy(1 / 1.2),
      reveal: (rect: CanvasRect) => viewport.reveal(rect, { padding: 48 }, { reason: "focus-in" }),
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
