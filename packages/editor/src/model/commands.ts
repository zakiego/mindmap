import { createId, getNode, isInSubtree, subtreeIds } from "./map"
import type { MindMap, MindNode, NodeId, Point, Side } from "./types"

type Placement = { branch?: number; side?: Side }

type InsertCommand = {
  type: "addChild" | "addSibling"
  parentId: NodeId
  index: number
  node: MindNode
  parentWasCollapsed: boolean
}

type Command =
  | InsertCommand
  | { type: "edit"; id: NodeId; from: string; to: string }
  | { type: "delete"; parentId: NodeId; index: number; nodes: MindNode[] }
  | { type: "move"; id: NodeId; from: Point | undefined; to: Point | undefined }
  | {
      type: "reparent"
      id: NodeId
      fromParentId: NodeId
      fromIndex: number
      toParentId: NodeId
      toIndex: number
      toParentWasCollapsed: boolean
      fromOffset: Point | undefined
      from: Placement
      to: Placement
    }
  | { type: "toggleCollapse"; id: NodeId }

const BRANCHES = 6

function placementUnder(map: MindMap, parentId: NodeId, exclude?: NodeId): Placement {
  if (parentId !== map.rootId) return {}
  const siblings = getNode(map, parentId)
    .childIds.filter((id) => id !== exclude)
    .map((id) => getNode(map, id))
  const used = new Set(siblings.map((node) => node.branch))
  let branch = 0
  while (used.has(branch) && branch < BRANCHES) branch++
  if (branch === BRANCHES) branch = siblings.length % BRANCHES
  const sides = siblings.map((node, index) => node.side ?? (index < Math.ceil(siblings.length / 2) ? "right" : "left"))
  const right = sides.filter((side) => side === "right").length
  return { branch, side: right <= sides.length - right ? "right" : "left" }
}

function newNode(map: MindMap, parentId: NodeId, text: string): MindNode {
  return { id: createId(), parentId, childIds: [], text, collapsed: false, ...placementUnder(map, parentId) }
}

function addChild(map: MindMap, parentId: NodeId, text = ""): Command {
  const parent = getNode(map, parentId)
  return {
    type: "addChild",
    parentId,
    index: parent.childIds.length,
    node: newNode(map, parentId, text),
    parentWasCollapsed: parent.collapsed,
  }
}

function addSibling(map: MindMap, id: NodeId, text = ""): Command {
  const node = getNode(map, id)
  if (node.parentId === null) return addChild(map, id, text)
  const parent = getNode(map, node.parentId)
  return {
    type: "addSibling",
    parentId: parent.id,
    index: parent.childIds.indexOf(id) + 1,
    node: newNode(map, parent.id, text),
    parentWasCollapsed: parent.collapsed,
  }
}

function editText(map: MindMap, id: NodeId, text: string): Command | null {
  const from = getNode(map, id).text
  return from === text ? null : { type: "edit", id, from, to: text }
}

function deleteNode(map: MindMap, id: NodeId): Command | null {
  const node = getNode(map, id)
  if (node.parentId === null) return null
  const parent = getNode(map, node.parentId)
  return {
    type: "delete",
    parentId: parent.id,
    index: parent.childIds.indexOf(id),
    nodes: subtreeIds(map, id).map((nodeId) => getNode(map, nodeId)),
  }
}

function moveNode(map: MindMap, id: NodeId, offset: Point | undefined): Command | null {
  const from = getNode(map, id).offset
  if (from?.x === offset?.x && from?.y === offset?.y) return null
  return { type: "move", id, from, to: offset }
}

function reparent(map: MindMap, id: NodeId, toParentId: NodeId, toIndex?: number): Command | null {
  const node = getNode(map, id)
  const target = getNode(map, toParentId)
  if (node.parentId === null || isInSubtree(map, id, toParentId)) return null
  const fromParent = getNode(map, node.parentId)
  const fromIndex = fromParent.childIds.indexOf(id)
  const siblingsAfterRemoval =
    fromParent.id === target.id ? target.childIds.length - 1 : target.childIds.length
  const index = Math.max(0, Math.min(toIndex ?? siblingsAfterRemoval, siblingsAfterRemoval))
  if (fromParent.id === target.id && index === fromIndex) return null
  return {
    type: "reparent",
    id,
    fromParentId: fromParent.id,
    fromIndex,
    toParentId,
    toIndex: index,
    toParentWasCollapsed: target.collapsed,
    fromOffset: node.offset,
    from: { branch: node.branch, side: node.side },
    to: toParentId === map.rootId ? placementUnder(map, toParentId, id) : { branch: node.branch, side: node.side },
  }
}

function toggleCollapse(map: MindMap, id: NodeId): Command | null {
  return getNode(map, id).childIds.length === 0 ? null : { type: "toggleCollapse", id }
}

function withNodes(map: MindMap, nodes: Record<NodeId, MindNode>): MindMap {
  return { ...map, nodes, updatedAt: Date.now() }
}

function insertAt<T>(list: T[], index: number, item: T): T[] {
  return [...list.slice(0, index), item, ...list.slice(index)]
}

function patch(nodes: Record<NodeId, MindNode>, id: NodeId, change: Partial<MindNode>) {
  nodes[id] = { ...nodes[id]!, ...change }
}

function applyCommand(map: MindMap, command: Command): MindMap {
  const nodes = { ...map.nodes }
  switch (command.type) {
    case "addChild":
    case "addSibling": {
      const parent = nodes[command.parentId]!
      nodes[command.node.id] = command.node
      patch(nodes, parent.id, {
        childIds: insertAt(parent.childIds, command.index, command.node.id),
        collapsed: false,
      })
      break
    }
    case "edit":
      patch(nodes, command.id, { text: command.to })
      break
    case "delete": {
      for (const node of command.nodes) delete nodes[node.id]
      const parent = nodes[command.parentId]!
      patch(nodes, parent.id, {
        childIds: parent.childIds.filter((id) => id !== command.nodes[0]!.id),
      })
      break
    }
    case "move":
      patch(nodes, command.id, { offset: command.to })
      break
    case "reparent": {
      const from = nodes[command.fromParentId]!
      patch(nodes, from.id, { childIds: from.childIds.filter((id) => id !== command.id) })
      const to = nodes[command.toParentId]!
      patch(nodes, to.id, {
        childIds: insertAt(to.childIds, command.toIndex, command.id),
        collapsed: false,
      })
      patch(nodes, command.id, { parentId: command.toParentId, offset: undefined, ...command.to })
      break
    }
    case "toggleCollapse":
      patch(nodes, command.id, { collapsed: !nodes[command.id]!.collapsed })
      break
  }
  return withNodes(map, nodes)
}

function revertCommand(map: MindMap, command: Command): MindMap {
  const nodes = { ...map.nodes }
  switch (command.type) {
    case "addChild":
    case "addSibling": {
      delete nodes[command.node.id]
      const parent = nodes[command.parentId]!
      patch(nodes, parent.id, {
        childIds: parent.childIds.filter((id) => id !== command.node.id),
        collapsed: command.parentWasCollapsed,
      })
      break
    }
    case "edit":
      patch(nodes, command.id, { text: command.from })
      break
    case "delete": {
      for (const node of command.nodes) nodes[node.id] = node
      const parent = nodes[command.parentId]!
      patch(nodes, parent.id, {
        childIds: insertAt(parent.childIds, command.index, command.nodes[0]!.id),
      })
      break
    }
    case "move":
      patch(nodes, command.id, { offset: command.from })
      break
    case "reparent": {
      const to = nodes[command.toParentId]!
      patch(nodes, to.id, {
        childIds: to.childIds.filter((id) => id !== command.id),
        collapsed: command.toParentWasCollapsed,
      })
      const from = nodes[command.fromParentId]!
      patch(nodes, from.id, { childIds: insertAt(from.childIds, command.fromIndex, command.id) })
      patch(nodes, command.id, {
        parentId: command.fromParentId,
        offset: command.fromOffset,
        branch: command.from.branch,
        side: command.from.side,
      })
      break
    }
    case "toggleCollapse":
      patch(nodes, command.id, { collapsed: !nodes[command.id]!.collapsed })
      break
  }
  return withNodes(map, nodes)
}

export {
  addChild,
  addSibling,
  applyCommand,
  deleteNode,
  editText,
  moveNode,
  reparent,
  revertCommand,
  toggleCollapse,
}
export type { Command }

function moveAmongSiblings(map: MindMap, id: NodeId, by: -1 | 1): Command | null {
  const parentId = getNode(map, id).parentId
  if (parentId === null) return null
  const index = getNode(map, parentId).childIds.indexOf(id) + by
  if (index < 0) return null
  return reparent(map, id, parentId, index)
}

function indent(map: MindMap, id: NodeId): Command | null {
  const parentId = getNode(map, id).parentId
  if (parentId === null) return null
  const siblings = getNode(map, parentId).childIds
  const previous = siblings[siblings.indexOf(id) - 1]
  return previous ? reparent(map, id, previous) : null
}

function outdent(map: MindMap, id: NodeId): Command | null {
  const parentId = getNode(map, id).parentId
  if (parentId === null) return null
  const grandparentId = getNode(map, parentId).parentId
  if (grandparentId === null) return null
  const index = getNode(map, grandparentId).childIds.indexOf(parentId) + 1
  return reparent(map, id, grandparentId, index)
}

export { indent, moveAmongSiblings, outdent }
