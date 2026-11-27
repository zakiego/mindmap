import {
  createEditorStore,
  createMap,
  Editor,
  type EditorApi,
  type MapsMenuEntry,
  type MindMap,
  parseMap,
  serializeMap,
} from "@mindmap/editor"
import { onDocumentReload } from "mygo-runtime"
import { StrictMode, createRef } from "react"
import { createRoot } from "react-dom/client"
import "./global.css"
import { events, Files, MapDocument } from "./mygo"

const SAVE_DELAY = 300

function readContent(text: string): MindMap {
  if (text.trim() === "") return createMap()
  try {
    return parseMap(text)
  } catch (error) {
    console.warn(error)
    return createMap()
  }
}

async function entries(): Promise<MapsMenuEntry[]> {
  const recent = await Files.recent()
  return [
    { type: "item", value: "new", label: "New map" },
    { type: "item", value: "open", label: "Open…" },
    { type: "item", value: "save-as", label: "Save as…" },
    { type: "item", value: "rename", label: "Rename…" },
    ...(recent.length > 0
      ? ([
          { type: "separator", id: "recent" },
          { type: "group", label: "Recent", items: recent.map((file) => ({ value: `open:${file.path}`, label: file.name })) },
        ] satisfies MapsMenuEntry[])
      : []),
  ]
}

function onAction(value: string) {
  if (value === "new") return void Files.new()
  if (value === "open") return void Files.openDialog()
  if (value === "save-as") return void MapDocument.saveAs()
  if (value === "rename") return void MapDocument.rename()
  if (value.startsWith("open:")) void Files.open(value.slice("open:".length))
}

function isTextField(el: Element | null) {
  return el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA)$/.test(el.tagName))
}

async function start() {
  const store = createEditorStore(readContent(await MapDocument.content()))
  const api = createRef<EditorApi>()

  let timer: ReturnType<typeof setTimeout> | undefined
  store.subscribe((state, previous) => {
    if (state.map === previous.map) return
    clearTimeout(timer)
    timer = setTimeout(() => void MapDocument.setContent(serializeMap(store.getState().map)), SAVE_DELAY)
  })
  onDocumentReload(async () => store.getState().load(readContent(await MapDocument.content())))

  let lastKey = { command: "", at: 0 }
  addEventListener(
    "keydown",
    (event) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "z") return
      lastKey = { command: event.shiftKey ? "redo" : "undo", at: performance.now() }
    },
    { capture: true },
  )

  events.command.on((command) => {
    if (command === "undo" || command === "redo") {
      if (lastKey.command === command && performance.now() - lastKey.at < 150) return
      if (isTextField(document.activeElement)) return void document.execCommand(command)
    }
    const run = api.current?.[command as keyof EditorApi]
    run?.()
  })

  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <Editor
        store={store}
        apiRef={api}
        mapsMenu={{ entries, onAction }}
        exportLabel="Save as"
        onExport={() => void MapDocument.saveAs()}
      />
    </StrictMode>,
  )
}

void start()
