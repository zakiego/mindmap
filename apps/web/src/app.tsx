import { bindAutosave, createEditorStore, createIndexedDbStorage, createMap, Editor } from "@mindmap/editor"
import "@mindmap/editor/styles.css"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./global.css"

async function start() {
  const dev = import.meta.env.DEV ? await import("./dev-data") : null
  const fixture = dev?.devFixture()
  const storage = fixture?.storage ?? createIndexedDbStorage()
  const recent = (await storage.list())[0]
  const map = fixture?.map ?? ((recent && (await storage.load(recent.id))) || createMap())
  const store = createEditorStore(map)
  const autosave = bindAutosave(store, storage)
  addEventListener("pagehide", () => void autosave.flush())

  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <Editor store={store} storage={storage} />
      {dev && <dev.DevDataSwitch />}
    </StrictMode>,
  )
}

void start()
