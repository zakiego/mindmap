import { createStore, del, entries, get, set, type UseStore } from "idb-keyval"
import { validateMap } from "./file"
import { mapTitle } from "./map"
import type { MapSummary, MindMap } from "./types"

interface Storage {
  list(): Promise<MapSummary[]>
  load(id: string): Promise<MindMap | null>
  save(map: MindMap): Promise<void>
  remove(id: string): Promise<void>
}

function summarize(map: MindMap): MapSummary {
  return { id: map.id, title: mapTitle(map), updatedAt: map.updatedAt }
}

function byRecent(a: MapSummary, b: MapSummary) {
  return b.updatedAt - a.updatedAt
}

function createIndexedDbStorage(dbName = "mindmap", storeName = "maps"): Storage {
  let store: UseStore | undefined
  const db = () => (store ??= createStore(dbName, storeName))
  return {
    async list() {
      const rows = await entries<string, MindMap>(db())
      return rows.map(([, map]) => summarize(map)).sort(byRecent)
    },
    async load(id) {
      const value = await get<unknown>(id, db())
      return value === undefined ? null : validateMap(value)
    },
    async save(map) {
      await set(map.id, map, db())
    },
    async remove(id) {
      await del(id, db())
    },
  }
}

function createMemoryStorage(initial: MindMap[] = []): Storage {
  const maps = new Map(initial.map((map) => [map.id, structuredClone(map)]))
  return {
    async list() {
      return [...maps.values()].map(summarize).sort(byRecent)
    },
    async load(id) {
      const map = maps.get(id)
      return map ? structuredClone(map) : null
    },
    async save(map) {
      maps.set(map.id, structuredClone(map))
    },
    async remove(id) {
      maps.delete(id)
    },
  }
}

export { createIndexedDbStorage, createMemoryStorage, summarize }
export type { Storage }
