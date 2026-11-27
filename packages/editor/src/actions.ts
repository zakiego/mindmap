import {
  addChild,
  moveNode,
  addSibling,
  deleteNode,
  indent,
  moveAmongSiblings,
  outdent,
  toggleCollapse,
} from "./model/commands"
import type { EditorStore } from "./model/store"
import type { MindMap, NodeId } from "./model/types"
import type { MindmapAction } from "./tree/mindmap"

function performAction(store: EditorStore, action: MindmapAction, id: NodeId | null) {
  const state = store.getState()
  const { map } = state
  if (id === null || !map.nodes[id]) return
  switch (action) {
    case "addChild":
    case "addSibling": {
      const command = action === "addChild" ? addChild(map, id) : addSibling(map, id)
      state.dispatch(command)
      if (command.type === "addChild" || command.type === "addSibling") state.setEditing(command.node.id)
      return
    }
    case "edit":
      state.setEditing(id)
      return
    case "toggle":
      state.dispatch(toggleCollapse(map, id))
      return
    case "remove":
      state.dispatch(deleteNode(map, id))
      return
    case "moveUp":
      state.dispatch(moveAmongSiblings(map, id, -1))
      return
    case "moveDown":
      state.dispatch(moveAmongSiblings(map, id, 1))
      return
    case "indent":
      state.dispatch(indent(map, id))
      return
    case "outdent":
      state.dispatch(outdent(map, id))
      return
    case "resetPosition":
      state.dispatch(moveNode(map, id, undefined))
      return
  }
}

function availableActions(map: MindMap, id: NodeId | null): Record<MindmapAction, boolean> {
  const node = id === null ? undefined : map.nodes[id]
  const isRoot = node?.parentId === null
  return {
    addChild: !!node,
    addSibling: !!node,
    edit: !!node,
    toggle: !!node && node.childIds.length > 0,
    remove: !!node && !isRoot,
    moveUp: !!node && moveAmongSiblings(map, node.id, -1) !== null,
    moveDown: !!node && moveAmongSiblings(map, node.id, 1) !== null,
    indent: !!node && indent(map, node.id) !== null,
    outdent: !!node && outdent(map, node.id) !== null,
    resetPosition: !!node?.offset,
  }
}

export { availableActions, performAction }
