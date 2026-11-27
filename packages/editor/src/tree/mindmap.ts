import { createRovingFocus, definePrimitive, type SpatialRect, spatialMove } from "@ui-sdk/core"

type MindmapAction =
  | "addChild"
  | "addSibling"
  | "edit"
  | "toggle"
  | "remove"
  | "moveUp"
  | "moveDown"
  | "indent"
  | "outdent"
  | "resetPosition"

type MindmapOptions = {
  selected?: string
  onSelectNode?: (key: string) => void
  onAction?: (action: MindmapAction, key: string) => void
  onType?: (key: string, text: string) => void
  onAdd?: (kind: "child" | "sibling", key: string, text: string) => void
  onSetText?: (key: string, text: string) => void
  rectOf?: (key: string) => SpatialRect | undefined
}

type NodeProps = {
  value: string
  level: number
  expanded?: boolean
  side?: string
  setsize: number
  posinset: number
  label?: string
}

function isPrintable(event: KeyboardEvent) {
  return event.key.length === 1 && event.key !== " " && !event.ctrlKey && !event.metaKey && !event.altKey
}

const mindmap = definePrimitive({
  name: "mindmap",
  options: {
    selected: "string",
    onSelectNode: "callback",
    onAction: "callback",
    onType: "callback",
    onAdd: "callback",
    onSetText: "callback",
    rectOf: "value",
  },
  state: (options: MindmapOptions) => ({
    focused: null as string | null,
    selected: options.selected ?? null,
  }),
  sync: (options) => ({ selected: options.selected ?? null }),
  api: (context) => {
    const roving = createRovingFocus<{ focused: string | null; selected: string | null }, NodeProps>(context, {
      slot: "node",
      key: "focused",
      remember: false,
      preferred: (item) => item.key === context.store.get().selected,
      claims: (state, item) => state.selected === null || item.key === state.selected,
      move: spatialMove({
        rect: (el, key) => context.options().rectOf?.(key) ?? el.getBoundingClientRect(),
      }),
    })

    const act = (action: MindmapAction, key: string) => context.options().onAction?.(action, key)

    const keydown = (event: KeyboardEvent, el: HTMLElement, key: string, props: NodeProps) => {
      if (event.target !== el || event.isComposing) return
      const mirrored = props.side === "left"
      if (event.altKey && !event.metaKey && !event.ctrlKey) {
        const alt: Record<string, MindmapAction | undefined> = {
          ArrowUp: "moveUp",
          ArrowDown: "moveDown",
          ArrowRight: mirrored ? "outdent" : "indent",
          ArrowLeft: mirrored ? "indent" : "outdent",
        }
        const action = alt[event.key]
        if (action) {
          event.preventDefault()
          act(action, key)
        }
        return
      }
      if (event.metaKey || event.ctrlKey) return
      const plain: Record<string, MindmapAction | undefined> = {
        Tab: event.shiftKey ? undefined : "addChild",
        Enter: "addSibling",
        F2: "edit",
        " ": "toggle",
        Delete: "remove",
        Backspace: "remove",
      }
      const action = plain[event.key]
      if (action) {
        event.preventDefault()
        act(action, key)
        return
      }
      if (isPrintable(event)) {
        event.preventDefault()
        context.options().onType?.(key, event.key)
        return
      }
      roving.keydown(event, el)
    }

    const items = () =>
      roving.items().map((item) => ({ value: item.key, label: item.props.label ?? item.el.textContent ?? "" }))

    const resolve = (node: string) => {
      const all = items()
      const byKey = all.find((item) => item.value === node)
      if (byKey) return byKey.value
      const wanted = node.trim().toLowerCase()
      const matches = all.filter((item) => item.label.trim().toLowerCase() === wanted)
      if (matches.length === 1) return matches[0]!.value
      const names = all.map((item) => item.label || "(empty)").join(", ")
      throw new Error(
        matches.length > 1 ? `More than one node is called "${node}". Use its value.` : `No node "${node}". Nodes: ${names}.`,
      )
    }

    const nodeAction = (action: MindmapAction) => (node: string) => act(action, resolve(node))

    return {
      roving,
      keydown,
      items,
      focusNode: (key: string) => roving.focus(key),
      select: (node: string) => context.options().onSelectNode?.(resolve(node)),
      addChild: (node: string, text = "") => context.options().onAdd?.("child", resolve(node), text),
      addSibling: (node: string, text = "") => context.options().onAdd?.("sibling", resolve(node), text),
      setText: (node: string, text: string) => context.options().onSetText?.(resolve(node), text),
      edit: nodeAction("edit"),
      toggle: nodeAction("toggle"),
      remove: nodeAction("remove"),
      moveUp: nodeAction("moveUp"),
      moveDown: nodeAction("moveDown"),
      indent: nodeAction("indent"),
      outdent: nodeAction("outdent"),
    }
  },
  slots: (slot) => ({
    tree: slot({
      role: "tree",
      keys: { none: "Each node handles its own keys." },
    }),
    node: slot<NodeProps>({
      props: {
        value: "key",
        level: "number",
        expanded: "value",
        side: "string",
        setsize: "number",
        posinset: "number",
        label: "string",
      },
      role: "treeitem",
      focus: "roving",
      press: ({ api, key }) => api.select(key),
      attrs: (state, part) => ({
        tabindex: part.api.roving.tabIndex(state, part),
        "aria-level": String(part.props.level),
        "aria-setsize": String(part.props.setsize),
        "aria-posinset": String(part.props.posinset),
        "aria-expanded": part.props.expanded === undefined ? undefined : String(part.props.expanded),
        "aria-selected": String(part.key === state.selected),
      }),
      on: {
        keydown: (event, { el, key, props, api }) => {
          if (el) api.keydown(event as KeyboardEvent, el, key, props)
        },
        focus: (event, { el, key, api }) => {
          if (event.target === el) api.select(key)
        },
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
  }),
  agent: {
    actions: ["select", "addChild", "addSibling", "setText", "toggle", "remove", "moveUp", "moveDown", "indent", "outdent"],
    items: (api) => api.items(),
  },
})

export { mindmap }
export type { MindmapAction, MindmapOptions, NodeProps }
