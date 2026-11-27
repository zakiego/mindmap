import { addChild, applyCommand, moveNode } from "./commands"
import { InvalidMapError, parseMap, serializeMap } from "./file"
import { createMap } from "./map"
import type { MindMap } from "./types"

function sample(): MindMap {
  let map = createMap("Trip", "Japan 🇯🇵")
  const child = addChild(map, map.rootId, "مرحبا")
  map = applyCommand(map, child)
  if (child.type === "addChild") map = applyCommand(map, moveNode(map, child.node.id, { x: 3, y: 4 })!)
  return map
}

test("export then import gives back the same map", () => {
  const map = sample()
  expect(parseMap(serializeMap(map))).toEqual(map)
})

test("the file carries a version", () => {
  expect(JSON.parse(serializeMap(sample())).version).toBe(1)
})

const broken: [string, (file: { version: number; map: MindMap }) => unknown][] = [
  ["an unknown version", (f) => ({ ...f, version: 99 })],
  ["a missing root", (f) => ({ ...f, map: { ...f.map, rootId: "nope" } })],
  [
    "a child pointing at a missing node",
    (f) => {
      f.map.nodes[f.map.rootId]!.childIds.push("ghost")
      return f
    },
  ],
  [
    "a node outside the tree",
    (f) => {
      f.map.nodes.orphan = { id: "orphan", parentId: null, childIds: [], text: "", collapsed: false }
      return f
    },
  ],
  [
    "a cycle",
    (f) => {
      const root = f.map.nodes[f.map.rootId]!
      const childId = root.childIds[0]!
      f.map.nodes[childId]!.childIds.push(root.id)
      return f
    },
  ],
  [
    "a bad offset",
    (f) => {
      const childId = f.map.nodes[f.map.rootId]!.childIds[0]!
      ;(f.map.nodes[childId] as unknown as { offset: unknown }).offset = { x: "1" }
      return f
    },
  ],
]

test.each(broken)("rejects %s", (_, mutate) => {
  const file = JSON.parse(serializeMap(sample()))
  expect(() => parseMap(JSON.stringify(mutate(file)))).toThrow(InvalidMapError)
})

test("rejects text that isn't JSON", () => {
  expect(() => parseMap("not json")).toThrow(InvalidMapError)
})

test("keeps a known look and drops an unknown one", () => {
  const map = { ...sample(), look: "outline" as const }
  expect(parseMap(serializeMap(map)).look).toBe("outline")
  const file = JSON.parse(serializeMap(map))
  file.map.look = "neon"
  expect(parseMap(JSON.stringify(file)).look).toBeUndefined()
})
