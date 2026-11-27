import { checkServer, mount } from "@ui-sdk/core/testing"
import { type MindmapAction, mindmap } from "./mindmap"

const rects: Record<string, { left: number; top: number; right: number; bottom: number }> = {
  root: { left: -50, top: -20, right: 50, bottom: 20 },
  right: { left: 100, top: -20, right: 200, bottom: 20 },
  below: { left: 100, top: 40, right: 200, bottom: 80 },
  left: { left: -200, top: -20, right: -100, bottom: 20 },
}

const markup = `<tree aria-label="Plan">
  <node value="root" level="1" setsize="1" posinset="1" expanded="true">Plan</node>
  <node value="right" level="2" setsize="2" posinset="1" side="right">Right</node>
  <node value="below" level="2" setsize="2" posinset="2" side="right">Below</node>
  <node value="left" level="2" setsize="1" posinset="1" side="left">Left</node>
</tree>`

function setup() {
  const actions: [MindmapAction, string][] = []
  const typed: [string, string][] = []
  let selected = "root"
  const view = mount(
    mindmap,
    {
      selected,
      rectOf: (key) => rects[key],
      onSelectNode: (key) => {
        selected = key
      },
      onAction: (action, key) => actions.push([action, key]),
      onType: (key, text) => typed.push([key, text]),
    },
    markup,
  )
  return { view, actions, typed, selected: () => selected }
}

test("the selected node holds the only tab stop", () => {
  const { view } = setup()
  try {
    const stops = [...view.root.querySelectorAll('[role="treeitem"]')].filter((el) => el.getAttribute("tabindex") === "0")
    expect(stops).toHaveLength(1)
    expect(stops[0]).toHaveTextContent("Plan")
    expect(view.part("node", "root")).toHaveAttribute("aria-selected", "true")
    expect(view.part("node", "right")).toHaveAttribute("aria-selected", "false")
  } finally {
    view.unmount()
  }
})

test("arrows move to the nearest node on screen and select it", async () => {
  const { view, selected } = setup()
  try {
    await view.keys("Tab", "ArrowRight")
    expect(document.activeElement).toBe(view.part("node", "right"))
    expect(selected()).toBe("right")
    await view.keys("ArrowDown")
    expect(document.activeElement).toBe(view.part("node", "below"))
    await view.keys("ArrowLeft", "ArrowLeft")
    expect(document.activeElement).toBe(view.part("node", "left"))
  } finally {
    view.unmount()
  }
})

test("editing keys report actions on the focused node", async () => {
  const { view, actions } = setup()
  try {
    await view.keys("Tab", "Tab", "Enter", "F2", "Space", "Delete", "Backspace")
    expect(actions).toEqual([
      ["addChild", "root"],
      ["addSibling", "root"],
      ["edit", "root"],
      ["toggle", "root"],
      ["remove", "root"],
      ["remove", "root"],
    ])
  } finally {
    view.unmount()
  }
})

test("Shift+Tab leaves the map instead of adding a node", async () => {
  const { view, actions } = setup()
  try {
    await view.keys("Tab", "Shift+Tab")
    expect(actions).toEqual([])
  } finally {
    view.unmount()
  }
})

test("Alt+arrows move a node, mirrored on the left side", async () => {
  const { view, actions } = setup()
  try {
    await view.keys("Tab", "ArrowRight", "Alt+ArrowRight", "Alt+ArrowUp")
    await view.keys("ArrowLeft", "ArrowLeft", "Alt+ArrowRight", "Alt+ArrowDown")
    expect(actions).toEqual([
      ["indent", "right"],
      ["moveUp", "right"],
      ["outdent", "left"],
      ["moveDown", "left"],
    ])
  } finally {
    view.unmount()
  }
})

test("typing a character starts editing with it", async () => {
  const { view, typed } = setup()
  try {
    await view.keys("Tab", "a")
    expect(typed).toEqual([["root", "a"]])
  } finally {
    view.unmount()
  }
})

test("tree semantics are on the parts", () => {
  const { view } = setup()
  try {
    expect(view.root).toHaveAttribute("role", "tree")
    const right = view.part("node", "right")!
    expect(right).toHaveAttribute("role", "treeitem")
    expect(right).toHaveAttribute("aria-level", "2")
    expect(right).toHaveAttribute("aria-setsize", "2")
    expect(right).not.toHaveAttribute("aria-expanded")
    expect(view.part("node", "root")).toHaveAttribute("aria-expanded", "true")
  } finally {
    view.unmount()
  }
})

test("renders on the server", () => {
  checkServer(mindmap, { selected: "root" }, markup)
})
