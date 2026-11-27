"use client"

import { type PartProps, usePart, usePrimitive } from "@ui-sdk/react/primitive"
import { type Ref, useImperativeHandle } from "react"
import { type MindmapOptions, mindmap, type NodeProps } from "./mindmap"

type MindmapTreeApi = {
  focusNode: (key: string) => void
  nodeElement: (key: string) => HTMLElement | null
}

type MindmapTreeProps = MindmapOptions & PartProps<"div"> & { apiRef?: Ref<MindmapTreeApi> }

function MindmapTree({
  selected,
  onSelectNode,
  onAction,
  onType,
  onAdd,
  onSetText,
  rectOf,
  apiRef,
  ...props
}: MindmapTreeProps) {
  const handle = usePrimitive(mindmap, { selected, onSelectNode, onAction, onType, onAdd, onSetText, rectOf })
  useImperativeHandle(
    apiRef,
    () => ({
      focusNode: (key) => handle.api.focusNode(key),
      nodeElement: (key) => handle.api.roving.items().find((item) => item.key === key)?.el ?? null,
    }),
    [handle],
  )
  return usePart(handle, "tree", {}, props, "div")
}

function MindmapNode({
  value,
  level,
  expanded,
  side,
  setsize,
  posinset,
  label,
  ...props
}: NodeProps & Omit<PartProps<"div">, keyof NodeProps>) {
  return usePart(mindmap, "node", { value, level, expanded, side, setsize, posinset, label }, props, "div")
}

export { MindmapNode, MindmapTree }
export type { MindmapTreeApi }
