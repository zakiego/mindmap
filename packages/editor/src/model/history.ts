import { applyCommand, type Command, revertCommand } from "./commands"
import type { MindMap } from "./types"

const HISTORY_LIMIT = 200

type HistoryEntry = { command: Command; mergeKey?: string }

type History = {
  map: MindMap
  past: HistoryEntry[]
  future: HistoryEntry[]
}

function createHistory(map: MindMap): History {
  return { map, past: [], future: [] }
}

function mergeEdit(last: HistoryEntry | undefined, next: HistoryEntry): HistoryEntry | null {
  if (!last || !next.mergeKey || last.mergeKey !== next.mergeKey) return null
  const a = last.command
  const b = next.command
  if (a.type !== "edit" || b.type !== "edit" || a.id !== b.id) return null
  return { command: { ...b, from: a.from }, mergeKey: next.mergeKey }
}

function execute(history: History, command: Command, mergeKey?: string): History {
  const map = applyCommand(history.map, command)
  const entry: HistoryEntry = { command, mergeKey }
  const merged = mergeEdit(history.past.at(-1), entry)
  let past: HistoryEntry[]
  if (merged) {
    const rest = history.past.slice(0, -1)
    const noop = merged.command.type === "edit" && merged.command.from === merged.command.to
    past = noop ? rest : [...rest, merged]
  } else {
    past = [...history.past, entry].slice(-HISTORY_LIMIT)
  }
  return { map, past, future: [] }
}

function undo(history: History): History {
  const entry = history.past.at(-1)
  if (!entry) return history
  return {
    map: revertCommand(history.map, entry.command),
    past: history.past.slice(0, -1),
    future: [entry, ...history.future],
  }
}

function redo(history: History): History {
  const entry = history.future[0]
  if (!entry) return history
  return {
    map: applyCommand(history.map, entry.command),
    past: [...history.past, { command: entry.command }],
    future: history.future.slice(1),
  }
}

export { createHistory, execute, HISTORY_LIMIT, redo, undo }
export type { History, HistoryEntry }
