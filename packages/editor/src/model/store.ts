import { createStore } from "zustand/vanilla"
import type { Command } from "./commands"
import { createHistory, execute, type History, redo, undo } from "./history"
import type { Look, MindMap, NodeId } from "./types"

type EditorState = History & {
  selectedId: NodeId | null
  editingId: NodeId | null
  editSeed: string | null
  dispatch: (command: Command | null, options?: { mergeKey?: string }) => void
  undo: () => void
  redo: () => void
  load: (map: MindMap) => void
  rename: (title: string) => void
  setLook: (look: Look) => void
  select: (id: NodeId | null) => void
  setEditing: (id: NodeId | null, seed?: string) => void
}

function nearestExisting(map: MindMap, ids: (NodeId | null | undefined)[]): NodeId {
  for (const id of ids) if (id && map.nodes[id]) return id
  return map.rootId
}

function focusAfter(map: MindMap, command: Command, reverted: boolean): NodeId {
  switch (command.type) {
    case "addChild":
    case "addSibling":
      return nearestExisting(map, [reverted ? command.parentId : command.node.id])
    case "delete": {
      if (reverted) return command.nodes[0]!.id
      const siblings = map.nodes[command.parentId]?.childIds ?? []
      return nearestExisting(map, [
        siblings[Math.min(command.index, siblings.length - 1)],
        command.parentId,
      ])
    }
    default:
      return nearestExisting(map, [command.id])
  }
}

function createEditorStore(initial: MindMap) {
  return createStore<EditorState>()((set, get) => ({
    ...createHistory(initial),
    selectedId: initial.rootId,
    editingId: null,
    editSeed: null,
    dispatch: (command, options) => {
      if (!command) return
      const next = execute(get(), command, options?.mergeKey)
      set({ ...next, selectedId: focusAfter(next.map, command, false) })
    },
    undo: () => {
      const command = get().past.at(-1)?.command
      if (!command) return
      const next = undo(get())
      set({ ...next, selectedId: focusAfter(next.map, command, true), editingId: null })
    },
    redo: () => {
      const command = get().future[0]?.command
      if (!command) return
      const next = redo(get())
      set({ ...next, selectedId: focusAfter(next.map, command, false), editingId: null })
    },
    load: (map) =>
      set({ ...createHistory(map), selectedId: map.rootId, editingId: null }),
    rename: (title) => set({ map: { ...get().map, title, updatedAt: Date.now() } }),
    setLook: (look) => set({ map: { ...get().map, look, updatedAt: Date.now() } }),
    select: (id) => {
      if (id === null || get().map.nodes[id]) set({ selectedId: id })
    },
    setEditing: (id, seed) => set({ editingId: id, editSeed: seed ?? null }),
  }))
}

type EditorStore = ReturnType<typeof createEditorStore>

export { createEditorStore }
export type { EditorState, EditorStore }
