"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useStore } from "zustand"
import { type CanvasApi, CanvasPane, CanvasRoot, CanvasWorld } from "./canvas/canvas-react"
import { type Box, computeLayout, type Size } from "./layout/layout"
import { subtreeIds } from "./model/map"
import type { EditorStore } from "./model/store"
import type { Look, MindNode, NodeId } from "./model/types"

const DEFAULT_LOOK: Look = "branches"

type Sizes = Record<NodeId, Size>

function useNodeSizes() {
  const [sizes, setSizes] = useState<Sizes>({})
  const observer = useMemo(() => {
    if (typeof ResizeObserver === "undefined") return null
    return new ResizeObserver((entries) => {
      setSizes((previous) => {
        let next: Sizes | null = null
        for (const entry of entries) {
          const id = (entry.target as HTMLElement).dataset.nodeId
          if (!id) continue
          const box = entry.borderBoxSize[0]
          const width = Math.round(box?.inlineSize ?? (entry.target as HTMLElement).offsetWidth)
          const height = Math.round(box?.blockSize ?? (entry.target as HTMLElement).offsetHeight)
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

function NodeView({
  node,
  box,
  hidden,
  selected,
  observer,
  onSelect,
}: {
  node: MindNode
  box: Box
  hidden: number
  selected: boolean
  observer: ResizeObserver | null
  onSelect: (id: NodeId) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || !observer) return
    observer.observe(el)
    return () => observer.unobserve(el)
  }, [observer])
  return (
    <div
      ref={ref}
      data-slot="mindmap-node"
      data-node-id={node.id}
      data-root={node.parentId === null ? "" : undefined}
      data-collapsed={node.collapsed ? "" : undefined}
      data-selected={selected ? "" : undefined}
      data-depth={box.depth}
      data-branch={box.branch >= 0 ? box.branch % 6 : undefined}
      data-side={box.side}
      style={{ transform: `translate(${box.x}px, ${box.y}px)` }}
      onPointerDown={() => onSelect(node.id)}
    >
      {node.text}
      {node.collapsed && hidden > 0 && <span data-slot="mindmap-node-count">{hidden}</span>}
    </div>
  )
}

function Editor({ store }: { store: EditorStore }) {
  const map = useStore(store, (state) => state.map)
  const selectedId = useStore(store, (state) => state.selectedId)
  const select = useStore(store, (state) => state.select)
  const { sizes, observer } = useNodeSizes()
  const look = map.look ?? DEFAULT_LOOK
  const edgeAnchor = look === "outline" ? "bottom" : "middle"
  const layout = useMemo(
    () => computeLayout(map, (id) => sizes[id], { edgeAnchor }),
    [map, sizes, edgeAnchor],
  )
  const canvasRef = useRef<CanvasApi>(null)

  const measured = layout.order.every((id) => sizes[id])
  const fitted = useRef(false)
  useEffect(() => {
    if (fitted.current || !measured) return
    fitted.current = true
    canvasRef.current?.fit()
  }, [measured])

  return (
    <CanvasRoot
      aria-label={map.title}
      data-look={look}
      bounds={layout.bounds}
      apiRef={canvasRef}
    >
      <CanvasPane>
        <CanvasWorld>
          <svg data-slot="mindmap-edges" aria-hidden="true">
            {layout.edges.map((edge) => (
              <path
                key={edge.to}
                d={edge.d}
                data-depth={layout.boxes[edge.to]?.depth}
                data-branch={(layout.boxes[edge.to]?.branch ?? 0) % 6}
              />
            ))}
          </svg>
          {layout.order.map((id) => {
            const box = layout.boxes[id]!
            const node = map.nodes[id]!
            return (
              <NodeView
                key={id}
                node={node}
                box={box}
                hidden={node.collapsed ? subtreeIds(map, id).length - 1 : 0}
                selected={id === selectedId}
                observer={observer}
                onSelect={select}
              />
            )
          })}
        </CanvasWorld>
      </CanvasPane>
    </CanvasRoot>
  )
}

export { DEFAULT_LOOK, Editor }
