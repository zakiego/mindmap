"use client"

import type { CanvasRect } from "@ui-sdk/core"
import { type PartProps, usePart, usePrimitive } from "@ui-sdk/react/primitive"
import { type Ref, useImperativeHandle } from "react"
import { type CanvasOptions, canvas } from "./canvas"

type CanvasApi = {
  fit: () => boolean
  zoomIn: () => boolean
  zoomOut: () => boolean
  reveal: (rect: CanvasRect) => boolean
  toCanvas: (clientX: number, clientY: number) => { x: number; y: number }
  zoom: () => number
}

type CanvasRootProps = CanvasOptions & Omit<PartProps<"div">, "defaultValue"> & { apiRef?: Ref<CanvasApi> }

function CanvasRoot({ bounds, focus, defaultViewport, apiRef, ...props }: CanvasRootProps) {
  const handle = usePrimitive(canvas, { bounds, focus, defaultViewport })
  useImperativeHandle(
    apiRef,
    () => ({
      fit: () => handle.api.fit(),
      zoomIn: () => handle.api.zoomIn(),
      zoomOut: () => handle.api.zoomOut(),
      reveal: (rect) => handle.api.reveal(rect),
      toCanvas: (x, y) => handle.api.viewport.toCanvas(x, y),
      zoom: () => handle.api.viewport.get().zoom,
    }),
    [handle],
  )
  return usePart(handle, "root", {}, props, "div")
}

function CanvasPane(props: PartProps<"div">) {
  return usePart(canvas, "pane", {}, props, "div")
}

function CanvasWorld(props: PartProps<"div">) {
  return usePart(canvas, "world", {}, props, "div")
}

export { CanvasPane, CanvasRoot, CanvasWorld }
export type { CanvasApi }
