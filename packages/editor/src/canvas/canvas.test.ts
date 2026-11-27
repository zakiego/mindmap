import { checkServer, mount } from "@ui-sdk/core/testing"
import { canvas } from "./canvas"

const markup = `<root aria-label="Map"><pane><world></world></pane></root>`
const bounds = { left: -100, top: -50, right: 100, bottom: 50 }

function size(el: HTMLElement, width: number, height: number) {
  el.getBoundingClientRect = () =>
    ({ left: 0, top: 0, right: width, bottom: height, width, height, x: 0, y: 0 }) as DOMRect
  Object.defineProperty(el, "clientWidth", { value: width, configurable: true })
  Object.defineProperty(el, "clientHeight", { value: height, configurable: true })
}

test("fit centers the bounds without zooming past 100%", async () => {
  const view = mount(canvas, { bounds }, markup)
  try {
    size(view.root, 800, 600)
    view.api.fit()
    const { x, y, zoom } = view.state.viewport
    expect(zoom).toBe(1)
    expect(x).toBe(400)
    expect(y).toBe(300)
  } finally {
    view.unmount()
  }
})

test("0 on the focused canvas fits, + and - zoom", async () => {
  const view = mount(canvas, { bounds, defaultViewport: { x: 0, y: 0, zoom: 2 } }, markup)
  try {
    size(view.root, 800, 600)
    await view.keys("Tab", "0")
    expect(view.state.viewport.zoom).toBe(1)
    await view.keys("=")
    expect(view.state.viewport.zoom).toBeGreaterThan(1)
    await view.keys("-", "-")
    expect(view.state.viewport.zoom).toBeLessThan(1)
  } finally {
    view.unmount()
  }
})

test("the world follows the viewport through one transform", async () => {
  const view = mount(canvas, { defaultViewport: { x: 10, y: 20, zoom: 1.5 } }, markup)
  try {
    expect(view.part("world")?.getAttribute("style")).toContain("1.5")
  } finally {
    view.unmount()
  }
})

test("renders on the server", () => {
  checkServer(canvas, {}, markup)
})
