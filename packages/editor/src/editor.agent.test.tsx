import { render, screen } from "@testing-library/react"
import { createAgent } from "@ui-sdk/react/agent"
import { Editor } from "./editor"
import { addChild } from "./model/commands"
import { createMap } from "./model/map"
import { createMemoryStorage } from "./model/storage"
import { createEditorStore } from "./model/store"

let approve = false
const agent = createAgent({ allow: (step) => !step.confirm || approve })

function setup() {
  const map = createMap("Trip", "Japan")
  const store = createEditorStore(map)
  store.getState().dispatch(addChild(store.getState().map, map.rootId, "Tokyo"))
  store.getState().dispatch(addChild(store.getState().map, map.rootId, "Kyoto"))
  render(<Editor store={store} storage={createMemoryStorage([map])} />)
  return { store }
}

test("an agent can find every control and restructure the map", async () => {
  const { store } = setup()
  const components = agent.snapshot().filter((entry) => !entry.offPage && entry.component !== "more")
  for (const entry of components) {
    expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy()
  }
  const labels = components.map((entry) => entry.label)
  for (const label of ["Mind map", "Trip, maps", "Look", "Map tools", "Canvas", "Node actions"]) {
    expect(labels, `${label} is missing from the snapshot`).toContain(label)
  }
  const tree = components.find((entry) => entry.label === "Mind map" && entry.actions?.includes("addChild"))
  expect(tree?.items?.map((item) => item.label)).toEqual(expect.arrayContaining(["Japan", "Tokyo", "Kyoto"]))

  const result = await agent.act({
    steps: [
      { ref: "Mind map", action: "addChild", args: ["Tokyo", "Shibuya"] },
      { ref: "Mind map", action: "addSibling", args: ["Shibuya", "Asakusa"] },
      { ref: "Mind map", action: "setText", args: ["Asakusa", "Asakusa temple"] },
      { ref: "Mind map", action: "moveUp", args: ["Asakusa temple"] },
      { ref: "Mind map", action: "outdent", args: ["Shibuya"] },
      { ref: "Mind map", action: "toggle", args: ["Tokyo"] },
    ],
  })
  expect(result.ok, result.error?.message).toBe(true)
  const undo = await agent.act({ steps: [{ ref: "Map tools", action: "press", args: ["Undo"] }] })
  expect(undo.ok, undo.error?.message).toBe(true)
  expect(store.getState().future).toHaveLength(1)
  const redo = await agent.act({ steps: [{ ref: "Map tools", action: "press", args: ["Redo"] }] })
  expect(redo.ok, redo.error?.message).toBe(true)

  const { map } = store.getState()
  const byText = (text: string) => Object.values(map.nodes).find((node) => node.text === text)!
  const tokyo = byText("Tokyo")
  expect(tokyo.childIds.map((id) => map.nodes[id]!.text)).toEqual(["Asakusa temple"])
  expect(tokyo.collapsed).toBe(true)
  expect(byText("Shibuya").parentId).toBe(map.rootId)
  expect(screen.getByRole("treeitem", { name: "Tokyo" })).toHaveAttribute("aria-expanded", "false")
})

test("a step naming a missing node fails with the real names", async () => {
  setup()
  const result = await agent.act({ steps: [{ ref: "Mind map", action: "remove", args: ["Osaka"] }] })
  expect(result.ok).toBe(false)
  expect(result.error?.message).toContain("Tokyo")
})

test("deleting the map needs a person", async () => {
  const { store } = setup()
  const id = store.getState().map.id
  const remove = {
    steps: [
      { ref: "Trip, maps", action: "press", args: ["Delete map…"] },
      { ref: "Delete Trip?", action: "press", args: ["Delete map"] },
    ],
  }
  approve = false
  expect((await agent.act(remove)).ok).toBe(false)
  expect(store.getState().map.id).toBe(id)
})
