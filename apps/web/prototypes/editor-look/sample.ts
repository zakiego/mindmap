import { addChild, applyCommand, createMap, type MindMap, toggleCollapse } from "@mindmap/editor"

type Tree = [string, Tree[]?]

const plan: Tree = [
  "Launch Mindmap 1.0",
  [
    ["Research", [["Interview 8 heavy note-takers"], ["Compare XMind, Obsidian Canvas"]]],
    ["Editor", [["Keyboard map"], ["Drag to reparent"], ["Undo every command"]]],
    ["Desktop app", [["File storage", [["Recent files"], ["Save as .mindmap"]]], ["Menu bar"]]],
    ["Landing page", [["Hero shows the real editor"], ["Download links"]]],
    ["Release", [["Tag v1.0 and let CI build macOS, Windows and Linux"], ["Changelog"]]],
    ["Later", [["Share links on D1"], ["Themes"], ["Mobile"]]],
  ],
]

function buildSample(): { map: MindMap; selected: string } {
  let map = createMap("Launch plan", plan[0])
  const ids = new Map<string, string>()
  const add = (parentId: string, [text, children]: Tree) => {
    const command = addChild(map, parentId, text)
    map = applyCommand(map, command)
    if (command.type !== "addChild") return
    ids.set(text, command.node.id)
    for (const child of children ?? []) add(command.node.id, child)
  }
  for (const child of plan[1] ?? []) add(map.rootId, child)
  map = applyCommand(map, toggleCollapse(map, ids.get("Later")!)!)
  return { map, selected: ids.get("Drag to reparent")! }
}

export { buildSample }
