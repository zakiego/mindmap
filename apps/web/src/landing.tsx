import "@mindmap/editor/styles.css"
import { StrictMode } from "react"
import { createRoot, hydrateRoot } from "react-dom/client"
import "./global.css"
import { Landing } from "./landing/landing"
import "./landing/landing.css"

const root = document.getElementById("root")!
const app = (
  <StrictMode>
    <Landing />
  </StrictMode>
)

if (root.hasChildNodes()) hydrateRoot(root, app)
else createRoot(root).render(app)
