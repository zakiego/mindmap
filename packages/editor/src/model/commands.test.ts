import {
  addChild,
  addSibling,
  applyCommand,
  type Command,
  deleteNode,
  editText,
  indent,
  moveAmongSiblings,
  outdent,
  moveNode,
  reparent,
  revertCommand,
  toggleCollapse,
} from "./commands"
import { createMap, getNode } from "./map"
import type { MindMap } from "./types"

function run(map: MindMap, command: Command | null): MindMap {
  if (!command) throw new Error("expected a command")
  return applyCommand(map, command)
}

function nodesOf(map: MindMap) {
  return map.nodes
}

function sample() {
  let map = createMap("Plan", "Root")
  const root = map.rootId
  const a = addChild(map, root, "A")
  map = run(map, a)
  const b = addChild(map, root, "B")
  map = run(map, b)
  const aId = a.type === "addChild" ? a.node.id : ""
  const bId = b.type === "addChild" ? b.node.id : ""
  const a1 = addChild(map, aId, "A1")
  map = run(map, a1)
  const a1Id = a1.type === "addChild" ? a1.node.id : ""
  return { map, root, aId, bId, a1Id }
}

function expectRoundTrip(map: MindMap, command: Command | null) {
  if (!command) throw new Error("expected a command")
  const after = applyCommand(map, command)
  expect(nodesOf(after)).not.toEqual(nodesOf(map))
  expect(nodesOf(revertCommand(after, command))).toEqual(nodesOf(map))
  return after
}

describe("addChild", () => {
  test("appends a child and undo removes it", () => {
    const { map, aId } = sample()
    const command = addChild(map, aId, "A2")
    const after = expectRoundTrip(map, command)
    expect(getNode(after, aId).childIds).toHaveLength(2)
  })

  test("expands a collapsed parent and undo collapses it again", () => {
    const { map, aId } = sample()
    const collapsed = run(map, toggleCollapse(map, aId))
    const after = expectRoundTrip(collapsed, addChild(collapsed, aId))
    expect(getNode(after, aId).collapsed).toBe(false)
  })
})

describe("addSibling", () => {
  test("inserts right after the node", () => {
    const { map, root, aId, bId } = sample()
    const command = addSibling(map, aId, "between")
    const after = expectRoundTrip(map, command)
    const ids = getNode(after, root).childIds
    expect(ids[0]).toBe(aId)
    expect(getNode(after, ids[1]!).text).toBe("between")
    expect(ids[2]).toBe(bId)
  })

  test("on the root adds a child", () => {
    const { map, root } = sample()
    const command = addSibling(map, root)
    expect(command.type).toBe("addChild")
    expect(getNode(run(map, command), root).childIds).toHaveLength(3)
  })
})

describe("editText", () => {
  test("changes the text and undo restores it", () => {
    const { map, aId } = sample()
    const after = expectRoundTrip(map, editText(map, aId, "Alpha"))
    expect(getNode(after, aId).text).toBe("Alpha")
  })

  test("returns null when the text is the same", () => {
    const { map, aId } = sample()
    expect(editText(map, aId, "A")).toBeNull()
  })
})

describe("deleteNode", () => {
  test("removes the subtree and undo restores it in place", () => {
    const { map, root, aId, a1Id, bId } = sample()
    const after = expectRoundTrip(map, deleteNode(map, aId))
    expect(after.nodes[aId]).toBeUndefined()
    expect(after.nodes[a1Id]).toBeUndefined()
    expect(getNode(after, root).childIds).toEqual([bId])
  })

  test("refuses to delete the root", () => {
    const { map, root } = sample()
    expect(deleteNode(map, root)).toBeNull()
  })
})

describe("moveNode", () => {
  test("sets an offset and undo clears it", () => {
    const { map, bId } = sample()
    const after = expectRoundTrip(map, moveNode(map, bId, { x: 10, y: -4 }))
    expect(getNode(after, bId).offset).toEqual({ x: 10, y: -4 })
  })

  test("returns null for the same offset", () => {
    const { map, bId } = sample()
    expect(moveNode(map, bId, undefined)).toBeNull()
  })
})

describe("reparent", () => {
  test("moves a node under a new parent and undo puts it back", () => {
    const { map, root, aId, bId } = sample()
    const after = expectRoundTrip(map, reparent(map, bId, aId))
    expect(getNode(after, bId).parentId).toBe(aId)
    expect(getNode(after, root).childIds).toEqual([aId])
  })

  test("restores the manual offset on undo", () => {
    const { map, aId, bId } = sample()
    const moved = run(map, moveNode(map, bId, { x: 5, y: 5 }))
    const after = expectRoundTrip(moved, reparent(moved, bId, aId))
    expect(getNode(after, bId).offset).toBeUndefined()
  })

  test("reorders inside the same parent", () => {
    const { map, root, aId, bId } = sample()
    const after = expectRoundTrip(map, reparent(map, bId, root, 0))
    expect(getNode(after, root).childIds).toEqual([bId, aId])
  })

  test("refuses to move a node into its own subtree", () => {
    const { map, aId, a1Id } = sample()
    expect(reparent(map, aId, a1Id)).toBeNull()
    expect(reparent(map, aId, aId)).toBeNull()
  })

  test("refuses to move the root", () => {
    const { map, root, aId } = sample()
    expect(reparent(map, root, aId)).toBeNull()
  })

  test("returns null when nothing changes", () => {
    const { map, root, aId } = sample()
    expect(reparent(map, aId, root, 0)).toBeNull()
  })
})

describe("toggleCollapse", () => {
  test("flips collapsed and undo flips it back", () => {
    const { map, aId } = sample()
    const after = expectRoundTrip(map, toggleCollapse(map, aId))
    expect(getNode(after, aId).collapsed).toBe(true)
  })

  test("returns null on a leaf", () => {
    const { map, bId } = sample()
    expect(toggleCollapse(map, bId)).toBeNull()
  })
})

describe("moving with the keyboard", () => {
  test("moveAmongSiblings swaps with the neighbor and stops at the ends", () => {
    const { map, root, aId, bId } = sample()
    const down = run(map, moveAmongSiblings(map, aId, 1))
    expect(getNode(down, root).childIds).toEqual([bId, aId])
    expect(moveAmongSiblings(map, aId, -1)).toBeNull()
    expect(moveAmongSiblings(map, bId, 1)).toBeNull()
    expect(moveAmongSiblings(map, root, 1)).toBeNull()
  })

  test("indent makes the node the last child of its previous sibling", () => {
    const { map, aId, bId, a1Id } = sample()
    const after = run(map, indent(map, bId))
    expect(getNode(after, aId).childIds).toEqual([a1Id, bId])
    expect(indent(map, aId)).toBeNull()
  })

  test("outdent moves the node right after its parent", () => {
    const { map, root, aId, bId, a1Id } = sample()
    const after = run(map, outdent(map, a1Id))
    expect(getNode(after, root).childIds).toEqual([aId, a1Id, bId])
    expect(outdent(map, aId)).toBeNull()
  })
})

describe("branch placement", () => {
  test("reparenting onto the root assigns a free branch and undo restores the old one", () => {
    const { map, root, a1Id } = sample()
    const command = reparent(map, a1Id, root)
    const after = run(map, command)
    const placed = getNode(after, a1Id)
    expect(placed.side).toBeDefined()
    expect(placed.branch).not.toBe(getNode(after, getNode(after, root).childIds[0]!).branch)
    expect(nodesOf(revertCommand(after, command!))).toEqual(nodesOf(map))
  })
})
