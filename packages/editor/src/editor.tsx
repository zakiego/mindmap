"use client"

import { X } from "@phosphor-icons/react/ssr"
import { matchesShortcut } from "@ui-sdk/core"
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@ui-sdk/react/alert-dialog"
import { Button } from "@ui-sdk/react/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogTitle } from "@ui-sdk/react/dialog"
import { Field, FieldLabel } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import { Toast, ToastClose, ToastDescription, ToastRegion, ToastTitle, toast } from "@ui-sdk/react/toast"
import { useEffect, useRef, useState } from "react"
import { useStore } from "zustand"
import type { CanvasApi } from "./canvas/canvas-react"
import { downloadMap, pickMapFile } from "./files"
import { MapCanvas } from "./map-canvas"
import { createId, createMap, mapTitle } from "./model/map"
import type { Storage } from "./model/storage"
import type { EditorStore } from "./model/store"
import type { Look, MapSummary, MindMap } from "./model/types"
import { type MapsMenuAction, TopBar } from "./top-bar"
import type { MindmapTreeApi } from "./tree/tree-react"

const DEFAULT_LOOK: Look = "branches"

type EditorProps = {
  store: EditorStore
  storage: Storage
  onExport?: (map: MindMap) => void
  onImport?: () => Promise<MindMap | null>
}

function isTextField(target: EventTarget | null) {
  return target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA)$/.test(target.tagName))
}

function startOnEmptyRoot(store: EditorStore) {
  const { map, setEditing } = store.getState()
  const root = map.nodes[map.rootId]!
  if (root.text === "" && root.childIds.length === 0) setEditing(root.id)
}

function Editor({ store, storage, onExport = downloadMap, onImport = pickMapFile }: EditorProps) {
  const map = useStore(store, (state) => state.map)
  const look = map.look ?? DEFAULT_LOOK
  const canvasRef = useRef<CanvasApi | null>(null)
  const treeRef = useRef<MindmapTreeApi | null>(null)
  const [maps, setMaps] = useState<MapSummary[]>([])
  const [renaming, setRenaming] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => startOnEmptyRoot(store), [store])

  const open = async (next: MindMap) => {
    await storage.save(store.getState().map)
    store.getState().load(next)
    startOnEmptyRoot(store)
  }

  const onMapsAction = async (action: MapsMenuAction) => {
    if (action === "new") return open(createMap())
    if (action === "rename") return setRenaming(true)
    if (action === "delete") return setDeleting(true)
    if (action === "import") {
      try {
        const imported = await onImport()
        if (!imported) return
        const taken = (await storage.list()).some((summary) => summary.id === imported.id)
        const next = taken ? { ...imported, id: createId() } : imported
        await storage.save(next)
        await open(next)
        toast(`Imported ${mapTitle(next)}`)
      } catch (error) {
        console.warn(error)
        toast("Couldn't import that file", { description: "Pick a .mindmap file exported from Mindmap." })
      }
      return
    }
    const loaded = await storage.load(action.slice("open:".length))
    if (loaded) await open(loaded)
  }

  const removeCurrent = async () => {
    const current = store.getState().map
    await storage.remove(current.id)
    const next = (await storage.list())[0]
    const loaded = next ? await storage.load(next.id) : null
    store.getState().load(loaded ?? createMap())
    startOnEmptyRoot(store)
    toast(`Deleted ${mapTitle(current)}`)
  }

  return (
    <div
      data-slot="mindmap-editor"
      data-look={look}
      onKeyDown={(event) => {
        if (isTextField(event.target)) return
        const native = event.nativeEvent
        if (matchesShortcut(native, "mod+shift+z") || matchesShortcut(native, "mod+y")) {
          event.preventDefault()
          store.getState().redo()
        } else if (matchesShortcut(native, "mod+z")) {
          event.preventDefault()
          store.getState().undo()
        }
      }}
    >
      <TopBar
        store={store}
        look={look}
        canvas={() => canvasRef.current}
        maps={maps}
        onLoadMaps={() => void storage.list().then(setMaps)}
        onMapsAction={(action) => void onMapsAction(action)}
        onExport={() => onExport(store.getState().map)}
      />
      <MapCanvas key={map.id} store={store} look={look} canvasRef={canvasRef} treeRef={treeRef} />

      <Dialog open={renaming} onOpenChange={setRenaming}>
        <DialogBackdrop />
        <DialogContent>
          <DialogTitle>Rename map</DialogTitle>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              const title = String(new FormData(event.currentTarget).get("title") ?? "").trim()
              if (title) store.getState().rename(title)
              setRenaming(false)
            }}
          >
            <Field name="title">
              <FieldLabel>Name</FieldLabel>
              <Input defaultValue={mapTitle(map)} required autoFocus />
            </Field>
            <div data-slot="mindmap-dialog-actions">
              <DialogClose data-variant="secondary">Cancel</DialogClose>
              <Button type="submit" data-variant="primary">
                Rename
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleting} onOpenChange={setDeleting}>
        <AlertDialogBackdrop />
        <AlertDialogContent>
          <AlertDialogTitle>Delete {mapTitle(map)}?</AlertDialogTitle>
          <AlertDialogDescription>This can't be undone. Export it first to keep a copy.</AlertDialogDescription>
          <div data-slot="mindmap-dialog-actions">
            <AlertDialogClose data-variant="secondary">Cancel</AlertDialogClose>
            <AlertDialogClose
              value="confirm"
              data-variant="danger"
              data-agent-confirm="Deletes this map from the browser"
              onClick={() => void removeCurrent()}
            >
              Delete map
            </AlertDialogClose>
          </div>
        </AlertDialogContent>
      </AlertDialog>

      <ToastRegion>
        {() => (
          <Toast>
            <ToastTitle />
            <ToastDescription />
            <ToastClose aria-label="Dismiss">
              <X aria-hidden="true" weight="bold" />
            </ToastClose>
          </Toast>
        )}
      </ToastRegion>
    </div>
  )
}

export { DEFAULT_LOOK, Editor }
export type { EditorProps }
