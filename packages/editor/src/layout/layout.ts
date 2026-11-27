import type { MindMap, NodeId, Point } from "../model/types"

type Size = { width: number; height: number }

type Side = "root" | "left" | "right"

type Box = {
  id: NodeId
  x: number
  y: number
  width: number
  height: number
  side: Side
  depth: number
  branch: number
}

type Edge = { from: NodeId; to: NodeId; d: string }

type Bounds = { left: number; top: number; right: number; bottom: number }

type EdgeAnchor = "middle" | "bottom"

type LayoutOptions = { edgeAnchor?: EdgeAnchor }

type Layout = {
  boxes: Record<NodeId, Box>
  order: NodeId[]
  edges: Edge[]
  bounds: Bounds
}

const H_GAP = 56
const V_GAP = 12
const DEFAULT_SIZE: Size = { width: 120, height: 36 }

function splitRootChildren(map: MindMap, childIds: NodeId[]): { right: NodeId[]; left: NodeId[] } {
  const cut = Math.ceil(childIds.length / 2)
  const sideOf = (id: NodeId, index: number) => map.nodes[id]?.side ?? (index < cut ? "right" : "left")
  return {
    right: childIds.filter((id, index) => sideOf(id, index) === "right"),
    left: childIds.filter((id, index) => sideOf(id, index) === "left"),
  }
}

function computeLayout(
  map: MindMap,
  sizeOf: (id: NodeId) => Size | undefined = () => undefined,
  options: LayoutOptions = {},
): Layout {
  const anchor = options.edgeAnchor ?? "middle"
  const size = (id: NodeId) => sizeOf(id) ?? DEFAULT_SIZE
  const visibleChildren = (id: NodeId) => {
    const node = map.nodes[id]!
    return node.collapsed ? [] : node.childIds
  }

  const heights = new Map<NodeId, number>()
  const blockHeight = (ids: NodeId[]) =>
    ids.reduce((sum, id) => sum + subtreeHeight(id), 0) + Math.max(0, ids.length - 1) * V_GAP
  function subtreeHeight(id: NodeId): number {
    const cached = heights.get(id)
    if (cached !== undefined) return cached
    const height = Math.max(size(id).height, blockHeight(visibleChildren(id)))
    heights.set(id, height)
    return height
  }

  const boxes: Record<NodeId, Box> = {}
  const order: NodeId[] = []
  const edges: Edge[] = []

  function place(id: NodeId, side: Side, depth: number, branch: number, anchorX: number, centerY: number, shift: Point) {
    const node = map.nodes[id]!
    const { width, height } = size(id)
    const offset = node.offset ?? { x: 0, y: 0 }
    const total = { x: shift.x + offset.x, y: shift.y + offset.y }
    const x = (side === "left" ? anchorX - width : side === "right" ? anchorX : anchorX - width / 2) + total.x
    const y = centerY - height / 2 + total.y
    boxes[id] = { id, x, y, width, height, side, depth, branch }
    order.push(id)
    return { box: boxes[id]!, total }
  }

  function placeChildren(parent: Box, ids: NodeId[], side: "left" | "right", shift: Point) {
    const parentCenterY = parent.y + parent.height / 2 - shift.y
    let top = parentCenterY - blockHeight(ids) / 2
    const anchorX = side === "right" ? parent.x + parent.width + H_GAP - shift.x : parent.x - H_GAP - shift.x
    for (const id of ids) {
      const h = subtreeHeight(id)
      const branch = parent.depth === 0 ? (map.nodes[id]!.branch ?? rootChildren.indexOf(id)) : parent.branch
      const { box, total } = place(id, side, parent.depth + 1, branch, anchorX, top + h / 2, shift)
      edges.push({ from: parent.id, to: id, d: edgePath(parent, box, anchor) })
      placeChildren(box, visibleChildren(id), side, total)
      top += h + V_GAP
    }
  }

  const rootChildren = visibleChildren(map.rootId)
  const { box: root, total } = place(map.rootId, "root", 0, -1, 0, 0, { x: 0, y: 0 })
  const { right, left } = splitRootChildren(map, rootChildren)
  placeChildren(root, right, "right", total)
  placeChildren(root, left, "left", total)

  return { boxes, order, edges, bounds: boundsOf(Object.values(boxes)) }
}

function anchorY(box: Box, anchor: EdgeAnchor) {
  return anchor === "bottom" && box.depth > 0 ? box.y + box.height : box.y + box.height / 2
}

function edgePath(parent: Box, child: Box, anchor: EdgeAnchor = "middle"): string {
  const toRight = child.x + child.width / 2 >= parent.x + parent.width / 2
  const x1 = toRight ? parent.x + parent.width : parent.x
  const y1 = anchorY(parent, anchor)
  const x2 = toRight ? child.x : child.x + child.width
  const y2 = anchorY(child, anchor)
  const bend = (x2 - x1) / 2
  return `M ${round(x1)} ${round(y1)} C ${round(x1 + bend)} ${round(y1)}, ${round(x2 - bend)} ${round(y2)}, ${round(x2)} ${round(y2)}`
}

function round(n: number) {
  return Math.round(n * 10) / 10
}

function boundsOf(boxes: Box[]): Bounds {
  if (boxes.length === 0) return { left: 0, top: 0, right: 0, bottom: 0 }
  return {
    left: Math.min(...boxes.map((b) => b.x)),
    top: Math.min(...boxes.map((b) => b.y)),
    right: Math.max(...boxes.map((b) => b.x + b.width)),
    bottom: Math.max(...boxes.map((b) => b.y + b.height)),
  }
}

export { computeLayout, DEFAULT_SIZE, edgePath, H_GAP, splitRootChildren, V_GAP }
export type { Bounds, Box, Edge, EdgeAnchor, Layout, LayoutOptions, Side, Size }
