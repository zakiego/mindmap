import { addChild, applyCommand, toggleCollapse } from "./model/commands"
import { createMap } from "./model/map"
import type { MindMap, NodeId } from "./model/types"

type Tree = [string, Tree[]?, { collapsed?: boolean }?]

function build(title: string, [rootText, children]: Tree): MindMap {
  let map = createMap(title, rootText)
  const collapse: NodeId[] = []
  const add = (parentId: NodeId, [text, kids, flags]: Tree) => {
    const command = addChild(map, parentId, text)
    map = applyCommand(map, command)
    if (command.type !== "addChild") return
    for (const kid of kids ?? []) add(command.node.id, kid)
    if (flags?.collapsed) collapse.push(command.node.id)
  }
  for (const child of children ?? []) add(map.rootId, child)
  for (const id of collapse) map = applyCommand(map, toggleCollapse(map, id)!)
  return map
}

const LONG =
  "Book the venue in Banjarmasin for the whole Northwind team, confirm the catering for 140 people including vegetarian and halal options, arrange river boat transfers from the hotel each morning, and send the final agenda to Aleksandra Wiśniewska-Kowalczyk by Friday"

function worstCaseMap(): MindMap {
  return build("", [
    "Plan the 2027 offsite in Banjarmasin with the whole Northwind Industries team ✈️",
    [
      [LONG],
      ["🎉🥳🍕 Launch party", [["🎈"], ["Jo"]]],
      ["خطة التسويق للربع الثالث", [["مرحبا hello world"], ["Budget: ٣٥٠٠ دولار"]]],
      ["https://northwind-industries-holdings.example.com/projects/offsite-2027/planning/agenda-final-v12"],
      ["Tiếng Việt: Kế hoạch chuyến đi, ภาษาไทย: แผนการเดินทาง"],
      [""],
      ["Line one\nLine two\nLine three"],
      [
        "Vendors",
        Array.from({ length: 37 }, (_, i): Tree => [`Vendor ${i + 1}`]),
        { collapsed: true },
      ],
    ],
  ])
}

function deepMap(levels = 15): MindMap {
  let tree: Tree = [`Level ${levels}`]
  for (let level = levels - 1; level >= 1; level--) tree = [`Level ${level}`, [tree]]
  return build("15 levels deep", ["Root", [tree]])
}

function hugeMap(total = 500): MindMap {
  const branches = 8
  const perBranch = Math.floor((total - 1 - branches) / branches)
  const children: Tree[] = Array.from({ length: branches }, (_, b) => [
    `Branch ${b + 1}`,
    Array.from({ length: Math.ceil(perBranch / 6) }, (_, g): Tree => [
      `Topic ${b + 1}.${g + 1}`,
      Array.from({ length: 5 }, (_, n): Tree => [`Idea ${b + 1}.${g + 1}.${n + 1}`]),
    ]),
  ])
  return build("500+ nodes", ["Product roadmap", children])
}

function oneNodeMap(): MindMap {
  return createMap("", "Ideas")
}

export { deepMap, hugeMap, oneNodeMap, worstCaseMap }
