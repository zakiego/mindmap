"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useStore } from "zustand"
import { type CanvasApi, CanvasPane, CanvasRoot, CanvasWorld } from "./canvas/canvas-react"
import { computeLayout, type Size } from "./layout/layout"
import type { EditorStore } from "./model/store"
import type { MindNode, NodeId } from "./model/types"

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
  x,
  y,
  observer,
}: {
  node: MindNode
  x: number
  y: number
  observer: ResizeObserver | null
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
      style={{ transform: `translate(${x}px, ${y}px)` }}
    >
      {node.text}
    </div>
  )
}

function Editor({ store }: { store: EditorStore }) {
  const map = useStore(store, (state) => state.map)
  const { sizes, observer } = useNodeSizes()
  const layout = useMemo(() => computeLayout(map, (id) => sizes[id]), [map, sizes])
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
      bounds={layout.bounds}
      apiRef={canvasRef}
    >
      <CanvasPane>
        <CanvasWorld>
          <svg data-slot="mindmap-edges" aria-hidden="true">
            {layout.edges.map((edge) => (
              <path key={edge.to} d={edge.d} data-depth={layout.boxes[edge.to]?.depth} />
            ))}
          </svg>
          {layout.order.map((id) => {
            const box = layout.boxes[id]!
            return <NodeView key={id} node={map.nodes[id]!} x={box.x} y={box.y} observer={observer} />
          })}
        </CanvasWorld>
      </CanvasPane>
    </CanvasRoot>
  )
}

export { Editor }
