"use client"

import { Textarea } from "@ui-sdk/react/textarea"
import { useEffect, useRef } from "react"
import { performAction } from "./actions"
import { editText } from "./model/commands"
import type { EditorStore } from "./model/store"
import type { NodeId } from "./model/types"

function NodeEditor({
  store,
  id,
  isRoot,
  text,
  seed,
  onDone,
}: {
  store: EditorStore
  id: NodeId
  isRoot: boolean
  text: string
  seed: string | null
  onDone: (refocus: boolean) => void
}) {
  const session = useRef(`edit-${id}-${Date.now()}`).current
  const ref = useRef<HTMLTextAreaElement>(null)
  const finished = useRef(false)

  const write = (value: string) => {
    const state = store.getState()
    state.dispatch(editText(state.map, id, value), { mergeKey: session })
  }

  const finish = (refocus: boolean) => {
    if (finished.current) return
    finished.current = true
    if (store.getState().editingId === id) store.getState().setEditing(null)
    onDone(refocus)
  }

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.focus()
    if (seed === null) el.select()
    else {
      write(seed)
      el.setSelectionRange(seed.length, seed.length)
    }
  }, [])

  return (
    <Textarea
      ref={ref}
      aria-label="Node text"
      dir="auto"
      placeholder={isRoot ? "Main idea" : undefined}
      rows={1}
      autoResize
      submitShortcut="enter"
      defaultValue={seed ?? text}
      onValueChange={(value) => write(value)}
      onSubmit={() => finish(true)}
      onBlur={() => finish(false)}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault()
          finish(true)
        } else if (event.key === "Tab" && !event.shiftKey) {
          event.preventDefault()
          finish(false)
          performAction(store, "addChild", id)
        }
      }}
    />
  )
}

export { NodeEditor }
