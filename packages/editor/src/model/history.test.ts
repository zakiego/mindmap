import { addChild, editText } from "./commands"
import { createHistory, execute, HISTORY_LIMIT, redo, undo } from "./history"
import { createMap } from "./map"

test("undo and redo walk the stack", () => {
  const map = createMap("Plan", "Root")
  let history = createHistory(map)
  history = execute(history, addChild(history.map, map.rootId, "A"))
  history = execute(history, addChild(history.map, map.rootId, "B"))
  expect(history.map.nodes[map.rootId]!.childIds).toHaveLength(2)

  history = undo(history)
  history = undo(history)
  expect(history.map.nodes).toEqual(map.nodes)
  expect(undo(history)).toBe(history)

  history = redo(history)
  history = redo(history)
  expect(history.map.nodes[map.rootId]!.childIds).toHaveLength(2)
  expect(redo(history)).toBe(history)
})

test("a new command clears the redo stack", () => {
  const map = createMap()
  let history = execute(createHistory(map), addChild(map, map.rootId))
  history = undo(history)
  history = execute(history, addChild(history.map, map.rootId))
  expect(history.future).toHaveLength(0)
})

test("edits in one session merge into one undo step", () => {
  const map = createMap("Plan", "")
  const root = map.rootId
  let history = createHistory(map)
  for (const text of ["H", "He", "Hel", "Hello"]) {
    history = execute(history, editText(history.map, root, text)!, "session-1")
  }
  expect(history.past).toHaveLength(1)
  expect(history.map.nodes[root]!.text).toBe("Hello")
  history = undo(history)
  expect(history.map.nodes[root]!.text).toBe("")
})

test("a new session starts a new undo step", () => {
  const map = createMap("Plan", "")
  const root = map.rootId
  let history = createHistory(map)
  history = execute(history, editText(history.map, root, "One")!, "session-1")
  history = execute(history, editText(history.map, root, "Two")!, "session-2")
  expect(history.past).toHaveLength(2)
})

test("typing back to the original text drops the step", () => {
  const map = createMap("Plan", "A")
  const root = map.rootId
  let history = createHistory(map)
  history = execute(history, editText(history.map, root, "AB")!, "s")
  history = execute(history, editText(history.map, root, "A")!, "s")
  expect(history.past).toHaveLength(0)
})

test(`keeps at most ${HISTORY_LIMIT} steps`, () => {
  const map = createMap()
  let history = createHistory(map)
  for (let i = 0; i < HISTORY_LIMIT + 25; i++) {
    history = execute(history, addChild(history.map, map.rootId))
  }
  expect(history.past).toHaveLength(HISTORY_LIMIT)
})
