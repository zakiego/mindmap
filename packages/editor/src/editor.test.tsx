import { act, fireEvent, render, screen } from "@testing-library/react"
import { addChild, toggleCollapse } from "./model/commands"
import { createMap } from "./model/map"
import { createEditorStore } from "./model/store"
import { Editor } from "./editor"

function setup() {
  const map = createMap("Trip", "Japan")
  const store = createEditorStore(map)
  store.getState().dispatch(addChild(store.getState().map, map.rootId, "Tokyo"))
  store.getState().dispatch(addChild(store.getState().map, map.rootId, "Kyoto"))
  return { store, map }
}

test("renders every node and one edge per child", () => {
  const { store } = setup()
  const { container } = render(<Editor store={store} />)
  expect(screen.getByText("Japan")).toBeInTheDocument()
  expect(screen.getByText("Tokyo")).toBeInTheDocument()
  expect(screen.getByText("Kyoto")).toBeInTheDocument()
  expect(container.querySelectorAll('[data-slot="mindmap-edges"] path')).toHaveLength(2)
})

test("the canvas is named after the map and takes focus", () => {
  const { store } = setup()
  render(<Editor store={store} />)
  const canvas = screen.getByLabelText("Trip")
  expect(canvas).toHaveAttribute("tabindex", "0")
  expect(canvas).toHaveAttribute("data-slot", "mindmap-canvas")
})

test("re-renders when the store changes", () => {
  const { store, map } = setup()
  render(<Editor store={store} />)
  act(() => store.getState().dispatch(addChild(store.getState().map, map.rootId, "Osaka")))
  expect(screen.getByText("Osaka")).toBeInTheDocument()
})

test("a collapsed node shows how many nodes it hides", () => {
  const { store } = setup()
  const s = store.getState
  const tokyo = s().map.nodes[s().map.rootId]!.childIds[0]!
  act(() => {
    s().dispatch(addChild(s().map, tokyo, "Shibuya"))
    s().dispatch(addChild(s().map, tokyo, "Asakusa"))
    s().dispatch(toggleCollapse(s().map, tokyo))
  })
  render(<Editor store={store} />)
  expect(screen.queryByText("Shibuya")).not.toBeInTheDocument()
  expect(screen.getByText("Tokyo").querySelector('[data-slot="mindmap-node-count"]')).toHaveTextContent("2")
})

test("pressing a node selects it", () => {
  const { store } = setup()
  render(<Editor store={store} />)
  const kyoto = screen.getByText("Kyoto")
  fireEvent.pointerDown(kyoto)
  expect(kyoto).toHaveAttribute("data-selected")
  expect(screen.getByText("Japan")).not.toHaveAttribute("data-selected")
})

test("uses the branches look unless the map picks another", () => {
  const { store } = setup()
  render(<Editor store={store} />)
  const canvas = screen.getByLabelText("Trip")
  expect(canvas).toHaveAttribute("data-look", "branches")
  act(() => store.getState().setLook("outline"))
  expect(canvas).toHaveAttribute("data-look", "outline")
})
