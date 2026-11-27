type NodeId = string

type Point = { x: number; y: number }

type MindNode = {
  id: NodeId
  parentId: NodeId | null
  childIds: NodeId[]
  text: string
  collapsed: boolean
  offset?: Point
  branch?: number
  side?: Side
}

type Side = "left" | "right"

type Look = "branches" | "cards" | "outline"

type MindMap = {
  id: string
  title: string
  look?: Look
  rootId: NodeId
  nodes: Record<NodeId, MindNode>
  updatedAt: number
}

type MapSummary = {
  id: string
  title: string
  updatedAt: number
}

export type { Look, MapSummary, MindMap, MindNode, NodeId, Point, Side }
