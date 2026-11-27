"use client"

import { bindDrag } from "@ui-sdk/core"
import { Menu, MenuContent, MenuContextTrigger, MenuItem, MenuSeparator } from "@ui-sdk/react/menu"
import { type PointerEvent as ReactPointerEvent, type Ref, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useStore } from "zustand"
import { availableActions, performAction } from "./actions"
import { type CanvasApi, CanvasPane, CanvasRoot, CanvasWorld } from "./canvas/canvas-react"
import { type Bounds, computeLayout, edgePath, type Layout, type Size } from "./layout/layout"
import { addChild, addSibling, editText, moveNode, reparent } from "./model/commands"
import { isInSubtree, subtreeIds } from "./model/map"
import type { EditorStore } from "./model/store"
import type { Look, MindMap, NodeId, Point } from "./model/types"
import { NodeEditor } from "./node-editor"
import type { MindmapAction } from "./tree/mindmap"
import { MindmapNode, MindmapTree, type MindmapTreeApi } from "./tree/tree-react"

const DRAG_THRESHOLD = 6
const CAN_MORPH_EDGES = typeof CSS !== "undefined" && CSS.supports("d", 'path("M 0 0")')

type Sizes = Record<NodeId, Size>
type Drag = { id: NodeId; target: NodeId | null }

const MENU: { action: MindmapAction; label: string; shortcut: string }[][] = [
  [
    { action: "addChild", label: "Add child", shortcut: "tab" },
    { action: "addSibling", label: "Add sibling", shortcut: "enter" },
    { action: "edit", label: "Edit text", shortcut: "f2" },
    { action: "toggle", label: "Collapse", shortcut: "space" },
  ],
  [
    { action: "moveUp", label: "Move up", shortcut: "alt+arrowup" },
    { action: "moveDown", label: "Move down", shortcut: "alt+arrowdown" },
    { action: "indent", label: "Indent", shortcut: "alt+arrowright" },
    { action: "outdent", label: "Outdent", shortcut: "alt+arrowleft" },
    { action: "resetPosition", label: "Reset position", shortcut: "" },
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
  followFocus = true,
  viewBounds,
}: {
  store: EditorStore
  look: Look
  followFocus?: boolean
  viewBounds?: Bounds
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
  const layout = useMemo(
    () => computeLayout(map, (id) => sizes[id], { edgeAnchor }),
    [map, sizes, edgeAnchor],
  )
  const edgesRef = useRef<SVGSVGElement>(null)
  const previewRef = useRef<SVGPathElement>(null)
  const deltaRef = useRef<Point>({ x: 0, y: 0 })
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
    const box = selectedId && followFocus ? layoutRef.current.boxes[selectedId] : undefined
    if (box) canvasRef.current?.reveal({ left: box.x, top: box.y, right: box.x + box.width, bottom: box.y + box.height })
  }, [selectedId, canvasRef, followFocus])

  useEffect(() => {
    if (!followFocus || store.getState().editingId || !selectedId) return
    const active = document.activeElement
    const inTree = active?.closest('[data-slot="mindmap-tree"]')
    if (active === document.body || inTree) treeRef.current?.focusNode(selectedId)
  }, [selectedId, map, store, treeRef, followFocus])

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
    const svg = edgesRef.current
    const world = svg?.parentElement
    if (!canvas || !svg || !world) return
    const start = canvas.toCanvas(event.clientX, event.clientY)
    const moved = new Set(subtreeIds(state.map, id))
    const parentId = state.map.nodes[id]!.parentId!
    let nodes: HTMLElement[] = []
    let paths: SVGPathElement[] = []
    let incoming: SVGPathElement | null = null
    let incomingD = ""
    let target: NodeId | null = null

    const shifted = () => {
      const box = layoutRef.current.boxes[id]!
      return { ...box, x: box.x + deltaRef.current.x, y: box.y + deltaRef.current.y }
    }
    const reset = (canceled: boolean) => {
      for (const el of nodes) el.style.translate = ""
      for (const path of paths) path.style.transform = ""
      if (canceled && incoming) incoming.setAttribute("d", incomingD)
    }

    bindDrag(event.currentTarget, event.nativeEvent, {
      threshold: DRAG_THRESHOLD,
      cancelOnEscape: true,
      onStart: () => {
        clearTimeout(settleTimer.current)
        setSettling(false)
        deltaRef.current = { x: 0, y: 0 }
        nodes = [...world.querySelectorAll<HTMLElement>("[data-node-id]")].filter((el) =>
          moved.has(el.dataset.nodeId!),
        )
        paths = [...svg.querySelectorAll<SVGPathElement>("path[data-edge-to]")].filter((path) => {
          const to = path.dataset.edgeTo!
          return moved.has(to) && to !== id
        })
        incoming = svg.querySelector<SVGPathElement>(`path[data-edge-to="${CSS.escape(id)}"]`)
        incomingD = incoming?.getAttribute("d") ?? ""
        setDrag({ id, target: null })
      },
      onMove: ({ x, y }) => {
        const point = canvas.toCanvas(x, y)
        const delta = { x: point.x - start.x, y: point.y - start.y }
        deltaRef.current = delta
        const shift = `${delta.x}px ${delta.y}px`
        for (const el of nodes) el.style.translate = shift
        for (const path of paths) path.style.transform = `translate(${shift.replace(" ", ", ")})`
        const box = shifted()
        const parentBox = layoutRef.current.boxes[parentId]
        if (incoming && parentBox) incoming.setAttribute("d", edgePath(parentBox, box, edgeAnchor))
        const next = hitTest(layoutRef.current, point, (other) => moved.has(other))
        if (next !== target) {
          target = next
          setDrag({ id, target })
        }
        const targetBox = target ? layoutRef.current.boxes[target] : undefined
        if (targetBox) previewRef.current?.setAttribute("d", edgePath(targetBox, box, edgeAnchor))
      },
      onEnd: (_event, canceled) => {
        const delta = deltaRef.current
        const current = store.getState()
        const offset = current.map.nodes[id]!.offset ?? { x: 0, y: 0 }
        const command = canceled
          ? null
          : target
            ? reparent(current.map, id, target)
            : moveNode(current.map, id, { x: offset.x + delta.x, y: offset.y + delta.y })
        clearTimeout(settleTimer.current)
        if (CAN_MORPH_EDGES) {
          setSettling(true)
          settleTimer.current = setTimeout(() => setSettling(false), 260)
        }
        reset(!command)
        setDrag(null)
        current.dispatch(command)
      },
    })
  }

  const draggedBox = drag && layout.boxes[drag.id]
  const targetBox = drag?.target ? layout.boxes[drag.target] : undefined
  const preview =
    draggedBox && targetBox
      ? edgePath(
          targetBox,
          { ...draggedBox, x: draggedBox.x + deltaRef.current.x, y: draggedBox.y + deltaRef.current.y },
          edgeAnchor,
        )
      : null
  const rootBox = layout.boxes[map.rootId]
  const rootRect = useMemo(
    () =>
      rootBox && {
        left: rootBox.x,
        top: rootBox.y,
        right: rootBox.x + rootBox.width,
        bottom: rootBox.y + rootBox.height,
      },
    [rootBox],
  )
  const available = availableActions(map, selectedId)
  const selectedNode = selectedId ? map.nodes[selectedId] : undefined
  const labels: Partial<Record<MindmapAction, string>> = {
    toggle: selectedNode?.collapsed ? "Expand" : "Collapse",
  }
  const observe = useCallback(
    (el: HTMLDivElement | null) => {
      if (!el || !observer) return
      observer.observe(el)
      return () => observer.unobserve(el)
    },
    [observer],
  )

  return (
    <Menu onAction={(value) => performAction(store, value as MindmapAction, store.getState().selectedId)}>
      <MenuContextTrigger aria-label="Node actions" render={<div data-slot="mindmap-stage" />}>
        <CanvasRoot
          onPointerDown={(event) => {
            if (event.target === event.currentTarget) store.getState().select(null)
          }}
          aria-label="Canvas"
          bounds={viewBounds ?? layout.bounds}
          focus={viewBounds ? undefined : rootRect}
          apiRef={canvasRef}
        >
          <CanvasPane>
            <CanvasWorld>
              <svg ref={edgesRef} data-slot="mindmap-edges" aria-hidden="true">
                {layout.edges.map((edge) => {
                  const box = layout.boxes[edge.to]
                  return (
                    <path
                      key={edge.to}
                      d={edge.d}
                      data-edge-to={edge.to}
                      data-depth={box?.depth}
                      data-branch={(box?.branch ?? 0) % 6}
                      data-moving={drag?.target && drag.id === edge.to ? "" : undefined}
                    />
                  )
                })}
                {preview && (
                  <path ref={previewRef} data-slot="mindmap-drop-preview" d={preview} data-branch={(targetBox?.branch ?? 0) % 6} />
                )}
              </svg>
              <MindmapTree
                aria-label="Mind map"
                translate="no"
                selected={selectedId ?? undefined}
                rectOf={rectOf}
                apiRef={treeRef}
                data-settling={settling ? "" : undefined}
                onSelectNode={(key) => store.getState().select(key)}
                onAction={(action, key) => performAction(store, action, key)}
                onType={(key, text) => store.getState().setEditing(key, text)}
                onAdd={(kind, key, text) => {
                  const current = store.getState()
                  current.dispatch(
                    kind === "child" ? addChild(current.map, key, text) : addSibling(current.map, key, text),
                  )
                }}
                onSetText={(key, text) => {
                  const current = store.getState()
                  current.dispatch(editText(current.map, key, text))
                }}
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
                      label={node.text}
                      aria-label={node.text.trim() === "" && !editing ? "Empty node" : undefined}
                      ref={observe}
                      aria-description={hidden > 0 ? `${hidden} hidden` : undefined}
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
                      onDoubleClick={() => {
                        if (!editing) performAction(store, "edit", id)
                      }}
                    >
                      {editing ? (
                        <NodeEditor
                          key={`${id}-${editSeed ?? ""}`}
                          store={store}
                          id={id}
                          isRoot={node.parentId === null}
                          text={node.text}
                          seed={editSeed}
                          onDone={(refocus) => {
                            if (refocus) treeRef.current?.focusNode(id)
                          }}
                        />
                      ) : (
                        node.text || "\u200b"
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
      <MenuContent data-context-menu="" finalFocus={() => {
          const id = store.getState().selectedId
          return (id && treeRef.current?.nodeElement(id)) || undefined
        }}>
        {MENU.map((group, index) => (
          <MenuGroupItems
            key={group[0]!.action}
            group={group}
            available={available}
            labels={labels}
            separator={index > 0}
          />
        ))}
      </MenuContent>
    </Menu>
  )
}

function MenuGroupItems({
  group,
  available,
  labels,
  separator,
}: {
  group: (typeof MENU)[number]
  available: Record<MindmapAction, boolean>
  labels: Partial<Record<MindmapAction, string>>
  separator: boolean
}) {
  return (
    <>
      {separator && <MenuSeparator />}
      {group
        .filter((item) => item.action !== "resetPosition" || available.resetPosition)
        .map((item) => (
          <MenuItem
            key={item.action}
            value={item.action}
            shortcut={item.shortcut || undefined}
            disabled={!available[item.action]}
            data-danger={item.action === "remove" ? "" : undefined}
          >
            {labels[item.action] ?? item.label}
          </MenuItem>
        ))}
    </>
  )
}

export { MapCanvas }
