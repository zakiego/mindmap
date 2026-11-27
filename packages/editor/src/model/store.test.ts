import { addChild, addSibling, deleteNode, editText } from "./commands"
import { createMap } from "./map"
import { createEditorStore } from "./store"

function setup() {
  const map = createMap("Plan", "Root")
  const store = createEditorStore(map)
  return { store, root: map.rootId }
}

test("selects the node a command creates", () => {
  const { store, root } = setup()
  const command = addChild(store.getState().map, root, "A")
  store.getState().dispatch(command)
  expect(store.getState().selectedId).toBe(command.type === "addChild" && command.node.id)
})

test("undo of an insert selects the parent", () => {
  const { store, root } = setup()
  store.getState().dispatch(addChild(store.getState().map, root))
  store.getState().undo()
  expect(store.getState().selectedId).toBe(root)
})

test("delete selects the next sibling, then the parent", () => {
  const { store, root } = setup()
  const s = store.getState
  s().dispatch(addChild(s().map, root, "A"))
  const a = s().selectedId
  s().dispatch(addSibling(s().map, a!, "B"))
  const b = s().selectedId

  s().dispatch(deleteNode(s().map, a!))
  expect(s().selectedId).toBe(b)
  s().dispatch(deleteNode(s().map, b!))
  expect(s().selectedId).toBe(root)

  s().undo()
  expect(s().selectedId).toBe(b)
})

test("null commands do nothing", () => {
  const { store, root } = setup()
  const before = store.getState()
  store.getState().dispatch(deleteNode(before.map, root))
  expect(store.getState()).toBe(before)
})

test("load resets history and selection", () => {
  const { store, root } = setup()
  store.getState().dispatch(editText(store.getState().map, root, "Changed"))
  const other = createMap("Other")
  store.getState().load(other)
  expect(store.getState().past).toHaveLength(0)
  expect(store.getState().selectedId).toBe(other.rootId)
})

test("rename changes the title outside the undo stack", () => {
  const { store } = setup()
  store.getState().rename("Renamed")
  expect(store.getState().map.title).toBe("Renamed")
  expect(store.getState().past).toHaveLength(0)
})

test("setLook changes the look outside the undo stack", () => {
  const { store } = setup()
  store.getState().setLook("cards")
  expect(store.getState().map.look).toBe("cards")
  expect(store.getState().past).toHaveLength(0)
})
