import { Editor } from "@mindmap/editor"
import "@mindmap/editor/styles.css"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./global.css"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Editor />
  </StrictMode>,
)
