import { renderToString } from "react-dom/server"
import { MindmapNode, MindmapTree } from "./tree-react"

test("server markup gives the tab stop to the selected node only", () => {
  const html = renderToString(
    <MindmapTree aria-label="Plan" selected="b">
      <MindmapNode value="a" level={1} setsize={1} posinset={1} label="A">
        A
      </MindmapNode>
      <MindmapNode value="b" level={2} setsize={1} posinset={1} label="B">
        B
      </MindmapNode>
    </MindmapTree>,
  )
  const doc = new DOMParser().parseFromString(html, "text/html")
  const stops = [...doc.querySelectorAll('[role="treeitem"][tabindex="0"]')].map((el) => el.textContent)
  expect(stops).toEqual(["B"])
})
