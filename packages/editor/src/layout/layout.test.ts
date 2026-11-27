import { addChild, applyCommand, moveNode, toggleCollapse } from "../model/commands"
import { createMap } from "../model/map"
import type { MindMap, NodeId } from "../model/types"
import { computeLayout, DEFAULT_SIZE, H_GAP } from "./layout"

function withChildren(map: MindMap, parentId: NodeId, count: number) {
  const ids: NodeId[] = []
  for (let i = 0; i < count; i++) {
    const command = addChild(map, parentId, `n${i}`)
    map = applyCommand(map, command)
    if (command.type === "addChild") ids.push(command.node.id)
  }
  return { map, ids }
}

test("centers the root on the origin", () => {
  const map = createMap()
  const { boxes } = computeLayout(map)
  const root = boxes[map.rootId]!
  expect(root.x + root.width / 2).toBe(0)
  expect(root.y + root.height / 2).toBe(0)
})

test("splits root children right then left", () => {
  const base = createMap()
  const { map, ids } = withChildren(base, base.rootId, 5)
  const { boxes } = computeLayout(map)
  expect(ids.slice(0, 3).map((id) => boxes[id]!.side)).toEqual(["right", "right", "right"])
  expect(ids.slice(3).map((id) => boxes[id]!.side)).toEqual(["left", "left"])
})

test("children sit one gap away from the parent and don't overlap", () => {
  const base = createMap()
  const { map, ids } = withChildren(base, base.rootId, 4)
  const { boxes } = computeLayout(map)
  const root = boxes[base.rootId]!
  const right = ids.slice(0, 2).map((id) => boxes[id]!)
  for (const box of right) expect(box.x).toBe(root.x + root.width + H_GAP)
  expect(right[1]!.y).toBeGreaterThanOrEqual(right[0]!.y + DEFAULT_SIZE.height)
})

test("uses measured sizes", () => {
  const base = createMap()
  const { map, ids } = withChildren(base, base.rootId, 1)
  const { boxes } = computeLayout(map, (id) => (id === base.rootId ? { width: 300, height: 40 } : undefined))
  expect(boxes[base.rootId]!.width).toBe(300)
  expect(boxes[ids[0]!]!.x).toBe(150 + H_GAP)
})

test("collapsed nodes hide their subtree and its edges", () => {
  const base = createMap()
  const first = withChildren(base, base.rootId, 1)
  const child = first.ids[0]!
  const second = withChildren(first.map, child, 3)
  const collapsed = applyCommand(second.map, toggleCollapse(second.map, child)!)
  const layout = computeLayout(collapsed)
  expect(layout.order).toEqual([base.rootId, child])
  expect(layout.edges).toHaveLength(1)
})

test("a manual offset moves the node and its subtree", () => {
  const base = createMap()
  const first = withChildren(base, base.rootId, 1)
  const child = first.ids[0]!
  const second = withChildren(first.map, child, 1)
  const grandchild = second.ids[0]!
  const before = computeLayout(second.map).boxes
  const moved = applyCommand(second.map, moveNode(second.map, child, { x: 20, y: 30 })!)
  const after = computeLayout(moved).boxes
  expect(after[child]!.x - before[child]!.x).toBe(20)
  expect(after[grandchild]!.y - before[grandchild]!.y).toBe(30)
})

test("bounds cover every box", () => {
  const base = createMap()
  const { map } = withChildren(base, base.rootId, 6)
  const { boxes, bounds } = computeLayout(map)
  for (const box of Object.values(boxes)) {
    expect(box.x).toBeGreaterThanOrEqual(bounds.left)
    expect(box.y + box.height).toBeLessThanOrEqual(bounds.bottom)
  }
})

test("one edge per visible child, as a cubic curve", () => {
  const base = createMap()
  const { map } = withChildren(base, base.rootId, 3)
  const { edges } = computeLayout(map)
  expect(edges).toHaveLength(3)
  expect(edges[0]!.d).toMatch(/^M [-\d.]+ [-\d.]+ C /)
})

test("lays out 500 nodes 15 levels deep quickly", () => {
  let map = createMap()
  let parent = map.rootId
  for (let level = 0; level < 15; level++) {
    const next = withChildren(map, parent, 1)
    map = next.map
    parent = next.ids[0]!
  }
  map = withChildren(map, map.rootId, 485).map
  const start = performance.now()
  const layout = computeLayout(map)
  expect(layout.order).toHaveLength(501)
  expect(performance.now() - start).toBeLessThan(100)
})

test("every node knows which top-level branch it belongs to", () => {
  const base = createMap()
  const first = withChildren(base, base.rootId, 3)
  const second = withChildren(first.map, first.ids[2]!, 1)
  const { boxes } = computeLayout(second.map)
  expect(boxes[base.rootId]!.branch).toBe(-1)
  expect(first.ids.map((id) => boxes[id]!.branch)).toEqual([0, 1, 2])
  expect(boxes[second.ids[0]!]!.branch).toBe(2)
})

test("bottom anchors run edges into the node's bottom edge", () => {
  const base = createMap()
  const { map, ids } = withChildren(base, base.rootId, 1)
  const layout = computeLayout(map, undefined, { edgeAnchor: "bottom" })
  const child = layout.boxes[ids[0]!]!
  expect(layout.edges[0]!.d.endsWith(`${child.x} ${child.y + child.height}`)).toBe(true)
})
