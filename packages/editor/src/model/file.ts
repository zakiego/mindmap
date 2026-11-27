import type { Look, MindMap, MindNode } from "./types"

const LOOKS: readonly Look[] = ["branches", "cards", "outline"]

const FILE_VERSION = 1

type MindmapFile = { version: typeof FILE_VERSION; map: MindMap }

function serializeMap(map: MindMap): string {
  const file: MindmapFile = { version: FILE_VERSION, map }
  return `${JSON.stringify(file, null, 2)}\n`
}

class InvalidMapError extends Error {
  override name = "InvalidMapError"
}

function fail(reason: string): never {
  throw new InvalidMapError(reason)
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function readNode(id: string, value: unknown): MindNode {
  if (!isObject(value)) fail(`Node ${id} is not an object`)
  const { parentId, childIds, text, collapsed, offset, branch, side } = value
  if (value.id !== id) fail(`Node ${id} has a mismatched id`)
  if (parentId !== null && typeof parentId !== "string") fail(`Node ${id} has a bad parentId`)
  if (!Array.isArray(childIds) || !childIds.every((c) => typeof c === "string"))
    fail(`Node ${id} has bad childIds`)
  if (typeof text !== "string") fail(`Node ${id} has no text`)
  const node: MindNode = { id, parentId, childIds, text, collapsed: collapsed === true }
  if (typeof branch === "number" && Number.isInteger(branch) && branch >= 0) node.branch = branch
  if (side === "left" || side === "right") node.side = side
  if (offset !== undefined) {
    if (!isObject(offset) || typeof offset.x !== "number" || typeof offset.y !== "number")
      fail(`Node ${id} has a bad offset`)
    node.offset = { x: offset.x, y: offset.y }
  }
  return node
}

function validateMap(value: unknown): MindMap {
  if (!isObject(value)) fail("Map is not an object")
  const { id, title, rootId, nodes, updatedAt, look } = value
  if (typeof id !== "string" || typeof title !== "string" || typeof rootId !== "string")
    fail("Map is missing id, title or rootId")
  if (!isObject(nodes)) fail("Map has no nodes")

  const read: Record<string, MindNode> = {}
  for (const [nodeId, node] of Object.entries(nodes)) read[nodeId] = readNode(nodeId, node)

  const root = read[rootId]
  if (!root || root.parentId !== null) fail("Root node is missing or has a parent")

  const seen = new Set<string>()
  const stack = [rootId]
  while (stack.length > 0) {
    const current = read[stack.pop()!]!
    if (seen.has(current.id)) fail(`Node ${current.id} appears twice`)
    seen.add(current.id)
    for (const childId of current.childIds) {
      const child = read[childId]
      if (!child) fail(`Node ${current.id} points to missing child ${childId}`)
      if (child.parentId !== current.id) fail(`Node ${childId} has the wrong parent`)
      stack.push(childId)
    }
  }
  if (seen.size !== Object.keys(read).length) fail("Map has nodes outside the tree")

  const map: MindMap = {
    id,
    title,
    rootId,
    nodes: read,
    updatedAt: typeof updatedAt === "number" ? updatedAt : Date.now(),
  }
  if (LOOKS.includes(look as Look)) map.look = look as Look
  return map
}

function parseMap(text: string): MindMap {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    fail("File is not valid JSON")
  }
  if (!isObject(data)) fail("File is not a mindmap")
  if (data.version !== FILE_VERSION) fail(`Unsupported file version ${String(data.version)}`)
  return validateMap(data.map)
}

export { FILE_VERSION, InvalidMapError, LOOKS, parseMap, serializeMap, validateMap }
export type { MindmapFile }
