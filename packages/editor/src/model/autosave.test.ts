import { addChild } from "./commands"
import { bindAutosave } from "./autosave"
import { createMap } from "./map"
import { createMemoryStorage } from "./storage"
import { createEditorStore } from "./store"

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

test("saves once after changes settle", async () => {
  const map = createMap("Plan")
  const store = createEditorStore(map)
  const storage = createMemoryStorage()
  const save = vi.spyOn(storage, "save")
  const autosave = bindAutosave(store, storage, 400)

  store.getState().dispatch(addChild(store.getState().map, map.rootId, "A"))
  store.getState().dispatch(addChild(store.getState().map, map.rootId, "B"))
  expect(save).not.toHaveBeenCalled()

  await vi.advanceTimersByTimeAsync(400)
  expect(save).toHaveBeenCalledTimes(1)
  expect((await storage.load(map.id))?.nodes[map.rootId]?.childIds).toHaveLength(2)
  autosave.stop()
})

test("selection changes don't save", async () => {
  const map = createMap("Plan")
  const store = createEditorStore(map)
  const storage = createMemoryStorage()
  const save = vi.spyOn(storage, "save")
  const autosave = bindAutosave(store, storage)
  store.getState().setEditing(map.rootId)
  await vi.advanceTimersByTimeAsync(1000)
  expect(save).not.toHaveBeenCalled()
  autosave.stop()
})

test("stop writes what's pending", async () => {
  const map = createMap("Plan")
  const store = createEditorStore(map)
  const storage = createMemoryStorage()
  const autosave = bindAutosave(store, storage)
  store.getState().rename("Renamed")
  autosave.stop()
  await vi.runAllTimersAsync()
  expect((await storage.load(map.id))?.title).toBe("Renamed")
})
