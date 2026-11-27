import type { MindMap, MindNode, NodeId } from "./types"

function createId(): string {
  return crypto.randomUUID()
}

function createMap(title = "", rootText = ""): MindMap {
  const rootId = createId()
  return {
    id: createId(),
    title,
    rootId,
    nodes: {
      [rootId]: { id: rootId, parentId: null, childIds: [], text: rootText, collapsed: false },
    },
    updatedAt: Date.now(),
  }
}

function getNode(map: MindMap, id: NodeId): MindNode {
  const node = map.nodes[id]
  if (!node) throw new Error(`Unknown node ${id}`)
  return node
}

function subtreeIds(map: MindMap, id: NodeId): NodeId[] {
  const ids: NodeId[] = []
  const stack = [id]
  while (stack.length > 0) {
    const current = stack.pop()!
    ids.push(current)
    stack.push(...getNode(map, current).childIds)
  }
  return ids
}

function isInSubtree(map: MindMap, rootOfSubtree: NodeId, id: NodeId): boolean {
  let current: NodeId | null = id
  while (current !== null) {
    if (current === rootOfSubtree) return true
    current = getNode(map, current).parentId
  }
  return false
}

function depthOf(map: MindMap, id: NodeId): number {
  let depth = 0
  let current = getNode(map, id).parentId
  while (current !== null) {
    depth++
    current = getNode(map, current).parentId
  }
  return depth
}

function mapTitle(map: MindMap): string {
  const explicit = map.title.trim()
  if (explicit) return explicit
  const root = map.nodes[map.rootId]?.text.split("\n")[0]?.trim()
  return root || "Untitled map"
}

export { createId, createMap, mapTitle, depthOf, getNode, isInSubtree, subtreeIds }
