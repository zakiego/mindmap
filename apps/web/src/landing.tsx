import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./global.css"

function Landing() {
  return (
    <main style={{ padding: 32 }}>
      <h1>Mindmap</h1>
      <a href="/app">Open the app</a>
    </main>
  )
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Landing />
  </StrictMode>,
)
