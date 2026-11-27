type NodeId = string

type Point = { x: number; y: number }

type MindNode = {
  id: NodeId
  parentId: NodeId | null
  childIds: NodeId[]
  text: string
  collapsed: boolean
  offset?: Point
}

type MindMap = {
  id: string
  title: string
  rootId: NodeId
  nodes: Record<NodeId, MindNode>
  updatedAt: number
}

type MapSummary = {
  id: string
  title: string
  updatedAt: number
}

export type { MapSummary, MindMap, MindNode, NodeId, Point }
