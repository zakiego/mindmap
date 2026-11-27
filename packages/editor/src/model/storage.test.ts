import "fake-indexeddb/auto"
import { createMap } from "./map"
import { createIndexedDbStorage, createMemoryStorage, type Storage } from "./storage"

const storages: [string, () => Storage][] = [
  ["IndexedDB", () => createIndexedDbStorage(`test-${crypto.randomUUID()}`)],
  ["memory", () => createMemoryStorage()],
]

describe.each(storages)("%s storage", (_, make) => {
  test("saves, lists newest first, loads and removes", async () => {
    const storage = make()
    const older = { ...createMap("Older"), updatedAt: 1 }
    const newer = { ...createMap("Newer"), updatedAt: 2 }
    await storage.save(older)
    await storage.save(newer)

    expect((await storage.list()).map((m) => m.title)).toEqual(["Newer", "Older"])
    expect(await storage.load(older.id)).toEqual(older)

    await storage.remove(older.id)
    expect(await storage.load(older.id)).toBeNull()
    expect(await storage.list()).toHaveLength(1)
  })

  test("saving again overwrites the map", async () => {
    const storage = make()
    const map = createMap("First")
    await storage.save(map)
    await storage.save({ ...map, title: "Second" })
    expect((await storage.load(map.id))?.title).toBe("Second")
  })
})
