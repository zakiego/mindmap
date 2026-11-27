"use client"

import { bindDrag } from "@ui-sdk/core"
import { Menu, MenuContent, MenuContextTrigger, MenuItem, MenuSeparator } from "@ui-sdk/react/menu"
import { type PointerEvent as ReactPointerEvent, type Ref, useEffect, useMemo, useRef, useState } from "react"
import { useStore } from "zustand"
import { availableActions, performAction } from "./actions"
import { type CanvasApi, CanvasPane, CanvasRoot, CanvasWorld } from "./canvas/canvas-react"
import { computeLayout, edgePath, type Layout, type Size } from "./layout/layout"
import { moveNode, reparent } from "./model/commands"
import { isInSubtree, mapTitle, subtreeIds } from "./model/map"
import type { EditorStore } from "./model/store"
import type { Look, MindMap, NodeId, Point } from "./model/types"
import { NodeEditor } from "./node-editor"
import type { MindmapAction } from "./tree/mindmap"
import { MindmapNode, MindmapTree, type MindmapTreeApi } from "./tree/tree-react"

const DRAG_THRESHOLD = 6
const CAN_MORPH_EDGES = typeof CSS !== "undefined" && CSS.supports("d", 'path("M 0 0")')

type Sizes = Record<NodeId, Size>
type Drag = { id: NodeId; delta: Point; target: NodeId | null }

const MENU: { action: MindmapAction; label: string; shortcut: string }[][] = [
  [
    { action: "addChild", label: "Add child", shortcut: "tab" },
    { action: "addSibling", label: "Add sibling", shortcut: "enter" },
    { action: "edit", label: "Edit text", shortcut: "f2" },
    { action: "toggle", label: "Collapse or expand", shortcut: "space" },
  ],
  [
    { action: "moveUp", label: "Move up", shortcut: "alt+arrowup" },
    { action: "moveDown", label: "Move down", shortcut: "alt+arrowdown" },
    { action: "indent", label: "Indent", shortcut: "alt+arrowright" },
    { action: "outdent", label: "Outdent", shortcut: "alt+arrowleft" },
  ],
  [{ action: "remove", label: "Delete", shortcut: "delete" }],
]

function useNodeSizes() {
  const [sizes, setSizes] = useState<Sizes>({})
  const observer = useMemo(() => {
    if (typeof ResizeObserver === "undefined") return null
    return new ResizeObserver((entries) => {
      setSizes((previous) => {
        let next: Sizes | null = null
        for (const entry of entries) {
          const el = entry.target as HTMLElement
          const id = el.dataset.nodeId
          if (!id) continue
          const box = entry.borderBoxSize[0]
          const width = Math.round(box?.inlineSize ?? el.offsetWidth)
          const height = Math.round(box?.blockSize ?? el.offsetHeight)
          const old = previous[id]
          if (old?.width === width && old.height === height) continue
          next ??= { ...previous }
          next[id] = { width, height }
        }
        return next ?? previous
      })
    })
  }, [])
  useEffect(() => () => observer?.disconnect(), [observer])
  return { sizes, observer }
}

function withDragOffset(map: MindMap, drag: Drag | null): MindMap {
  if (!drag) return map
  const node = map.nodes[drag.id]!
  const offset = node.offset ?? { x: 0, y: 0 }
  return {
    ...map,
    nodes: {
      ...map.nodes,
      [drag.id]: { ...node, offset: { x: offset.x + drag.delta.x, y: offset.y + drag.delta.y } },
    },
  }
}

function hitTest(layout: Layout, point: Point, exclude: (id: NodeId) => boolean): NodeId | null {
  for (let i = layout.order.length - 1; i >= 0; i--) {
    const id = layout.order[i]!
    const box = layout.boxes[id]!
    if (exclude(id)) continue
    if (point.x >= box.x && point.x <= box.x + box.width && point.y >= box.y && point.y <= box.y + box.height) return id
  }
  return null
}

function MapCanvas({
  store,
  look,
  canvasRef,
  treeRef,
}: {
  store: EditorStore
  look: Look
  canvasRef: Ref<CanvasApi> & { current: CanvasApi | null }
  treeRef: Ref<MindmapTreeApi> & { current: MindmapTreeApi | null }
}) {
  const map = useStore(store, (state) => state.map)
  const selectedId = useStore(store, (state) => state.selectedId)
  const editingId = useStore(store, (state) => state.editingId)
  const editSeed = useStore(store, (state) => state.editSeed)
  const { sizes, observer } = useNodeSizes()
  const [drag, setDrag] = useState<Drag | null>(null)
  const dragRef = useRef<Drag | null>(null)
  const [settling, setSettling] = useState(false)
  const settleTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(settleTimer.current), [])

  const edgeAnchor = look === "outline" ? "bottom" : "middle"
  const shown = useMemo(() => withDragOffset(map, drag), [map, drag])
  const layout = useMemo(
    () => computeLayout(shown, (id) => sizes[id], { edgeAnchor }),
    [shown, sizes, edgeAnchor],
  )
  const layoutRef = useRef(layout)
  layoutRef.current = layout

  const measured = layout.order.every((id) => sizes[id])
  const fitted = useRef(false)
  useEffect(() => {
    if (fitted.current || !measured) return
    fitted.current = true
    canvasRef.current?.fit()
  }, [measured, canvasRef])

  useEffect(() => {
    const box = layoutRef.current.boxes[selectedId]
    if (box) canvasRef.current?.reveal({ left: box.x, top: box.y, right: box.x + box.width, bottom: box.y + box.height })
  }, [selectedId, canvasRef])

  useEffect(() => {
    if (store.getState().editingId) return
    const active = document.activeElement
    const inTree = active?.closest('[data-slot="mindmap-tree"]')
    if (active === document.body || inTree) treeRef.current?.focusNode(selectedId)
  }, [selectedId, map, store, treeRef])

  const rectOf = useMemo(
    () => (key: string) => {
      const box = layoutRef.current.boxes[key]
      return box && { left: box.x, top: box.y, right: box.x + box.width, bottom: box.y + box.height }
    },
    [],
  )

  const startDrag = (event: ReactPointerEvent<HTMLElement>, id: NodeId) => {
    const state = store.getState()
    if (event.button !== 0 || state.editingId === id || state.map.nodes[id]?.parentId === null) return
    const canvas = canvasRef.current
    if (!canvas) return
    const start = canvas.toCanvas(event.clientX, event.clientY)
    const exclude = (other: NodeId) => isInSubtree(store.getState().map, id, other)
    bindDrag(event.currentTarget, event.nativeEvent, {
      threshold: DRAG_THRESHOLD,
      onStart: () => {
        clearTimeout(settleTimer.current)
        setSettling(false)
      },
      cancelOnEscape: true,
      onMove: ({ x, y }) => {
        const point = canvas.toCanvas(x, y)
        const next: Drag = {
          id,
          delta: { x: point.x - start.x, y: point.y - start.y },
          target: hitTest(layoutRef.current, point, exclude),
        }
        dragRef.current = next
        setDrag(next)
      },
      onEnd: (_event, canceled) => {
        const last = dragRef.current
        dragRef.current = null
        setDrag(null)
        if (!last) return
        clearTimeout(settleTimer.current)
        if (CAN_MORPH_EDGES) {
          setSettling(true)
          settleTimer.current = setTimeout(() => setSettling(false), 260)
        }
        if (canceled) return
        const current = store.getState()
        if (last.target) {
          const target = current.map.nodes[last.target]!
          if (target.id !== current.map.nodes[id]!.parentId) current.dispatch(reparent(current.map, id, target.id))
          return
        }
        const offset = current.map.nodes[id]!.offset ?? { x: 0, y: 0 }
        current.dispatch(moveNode(current.map, id, { x: offset.x + last.delta.x, y: offset.y + last.delta.y }))
      },
    })
  }

  const draggedBox = drag && layout.boxes[drag.id]
  const targetBox = drag?.target ? layout.boxes[drag.target] : undefined
  const preview = draggedBox && targetBox ? edgePath(targetBox, draggedBox, edgeAnchor) : null
  const available = availableActions(map, selectedId)

  return (
    <Menu onAction={(value) => performAction(store, value as MindmapAction, store.getState().selectedId)}>
      <MenuContextTrigger render={<div data-slot="mindmap-stage" />}>
        <CanvasRoot aria-label={`${mapTitle(map)} canvas`} bounds={layout.bounds} apiRef={canvasRef}>
          <CanvasPane>
            <CanvasWorld>
              <svg data-slot="mindmap-edges" aria-hidden="true">
                {layout.edges.map((edge) => {
                  const box = layout.boxes[edge.to]
                  return (
                    <path
                      key={edge.to}
                      d={edge.d}
                      data-depth={box?.depth}
                      data-branch={(box?.branch ?? 0) % 6}
                      data-moving={drag?.target && drag.id === edge.to ? "" : undefined}
                    />
                  )
                })}
                {preview && (
                  <path data-slot="mindmap-drop-preview" d={preview} data-branch={(targetBox?.branch ?? 0) % 6} />
                )}
              </svg>
              <MindmapTree
                aria-label={mapTitle(map)}
                selected={selectedId}
                rectOf={rectOf}
                apiRef={treeRef}
                data-settling={settling ? "" : undefined}
                onSelectNode={(key) => store.getState().select(key)}
                onAction={(action, key) => performAction(store, action, key)}
                onType={(key, text) => store.getState().setEditing(key, text)}
              >
                {layout.order.map((id) => {
                  const box = layout.boxes[id]!
                  const node = map.nodes[id]!
                  const parent = node.parentId ? map.nodes[node.parentId] : null
                  const editing = editingId === id
                  const hidden = node.collapsed ? subtreeIds(map, id).length - 1 : 0
                  return (
                    <MindmapNode
                      key={id}
                      value={id}
                      level={box.depth + 1}
                      expanded={node.childIds.length > 0 ? !node.collapsed : undefined}
                      side={box.side}
                      setsize={parent ? parent.childIds.length : 1}
                      posinset={parent ? parent.childIds.indexOf(id) + 1 : 1}
                      aria-label={node.text.trim() === "" && !editing ? "Empty node" : undefined}
                      ref={(el: HTMLDivElement | null) => {
                        if (!el || !observer) return
                        observer.observe(el)
                        return () => observer.unobserve(el)
                      }}
                      data-node-id={id}
                      data-root={node.parentId === null ? "" : undefined}
                      data-depth={box.depth}
                      data-branch={box.branch >= 0 ? box.branch % 6 : undefined}
                      data-side={box.side}
                      data-editing={editing ? "" : undefined}
                      data-empty={node.text === "" ? "" : undefined}
                      data-dragging={drag?.id === id ? "" : undefined}
                      data-drop-target={drag?.target === id ? "" : undefined}
                      style={{ transform: `translate(${box.x}px, ${box.y}px)` }}
                      onPointerDown={(event) => startDrag(event, id)}
                    >
                      {editing ? (
                        <NodeEditor
                          key={`${id}-${editSeed ?? ""}`}
                          store={store}
                          id={id}
                          text={node.text}
                          seed={editSeed}
                          onDone={(refocus) => {
                            if (refocus) treeRef.current?.focusNode(id)
                          }}
                        />
                      ) : (
                        node.text
                      )}
                      {hidden > 0 && (
                        <span data-slot="mindmap-node-count" aria-hidden="true">
                          {hidden}
                        </span>
                      )}
                    </MindmapNode>
                  )
                })}
              </MindmapTree>
            </CanvasWorld>
          </CanvasPane>
        </CanvasRoot>
      </MenuContextTrigger>
      <MenuContent data-context-menu="" finalFocus={() => treeRef.current?.nodeElement(store.getState().selectedId) ?? undefined}>
        {MENU.map((group, index) => (
          <MenuGroupItems key={group[0]!.action} group={group} available={available} separator={index > 0} />
        ))}
      </MenuContent>
    </Menu>
  )
}

function MenuGroupItems({
  group,
  available,
  separator,
}: {
  group: (typeof MENU)[number]
  available: Record<MindmapAction, boolean>
  separator: boolean
}) {
  return (
    <>
      {separator && <MenuSeparator />}
      {group.map((item) => (
        <MenuItem
          key={item.action}
          value={item.action}
          shortcut={item.shortcut}
          disabled={!available[item.action]}
          data-danger={item.action === "remove" ? "" : undefined}
        >
          {item.label}
        </MenuItem>
      ))}
    </>
  )
}

export { MapCanvas }
