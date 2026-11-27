import type { Storage } from "./storage"
import type { EditorStore } from "./store"

function bindAutosave(store: EditorStore, storage: Storage, delay = 400) {
  let timer: ReturnType<typeof setTimeout> | undefined
  let pending = false
  const flush = () => {
    clearTimeout(timer)
    if (!pending) return Promise.resolve()
    pending = false
    return storage.save(store.getState().map)
  }
  const unsubscribe = store.subscribe((state, previous) => {
    if (state.map === previous.map) return
    pending = true
    clearTimeout(timer)
    timer = setTimeout(flush, delay)
  })
  return {
    flush,
    stop: () => {
      unsubscribe()
      void flush()
    },
  }
}

export { bindAutosave }
