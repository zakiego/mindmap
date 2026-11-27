import {
  addChild,
  addSibling,
  type Bounds,
  computeLayout,
  createEditorStore,
  type EditorStore,
  type MindMap,
  toggleCollapse,
} from "@mindmap/editor"

type Key = "Tab" | "Enter" | "↑" | "↓" | "←" | "→" | "Space"

type Step = { key: Key; caption: string; run: (store: EditorStore) => void }

const byText = (store: EditorStore, text: string) =>
  Object.values(store.getState().map.nodes).find((node) => node.text === text)!.id

function add(kind: "child" | "sibling", text: string) {
  return (store: EditorStore) => {
    const state = store.getState()
    const from = state.selectedId ?? state.map.rootId
    state.dispatch(kind === "child" ? addChild(state.map, from, text) : addSibling(state.map, from, text))
  }
}

const select = (text: string) => (store: EditorStore) => store.getState().select(byText(store, text))

const toggle = (store: EditorStore) => {
  const state = store.getState()
  if (state.selectedId) state.dispatch(toggleCollapse(state.map, state.selectedId))
}

const STEPS: Step[] = [
  { key: "Tab", caption: "Tab adds a child", run: add("child", "Tokyo") },
  { key: "Enter", caption: "Enter adds the next idea", run: add("sibling", "Kyoto") },
  { key: "Enter", caption: "Enter adds the next idea", run: add("sibling", "Osaka") },
  { key: "←", caption: "Arrows move between ideas", run: select("Kyoto") },
  { key: "Tab", caption: "Tab adds a child", run: add("child", "Temples") },
  { key: "Enter", caption: "Enter adds the next idea", run: add("sibling", "Tea house") },
  { key: "→", caption: "Arrows move between ideas", run: select("Trip to Japan") },
  { key: "Tab", caption: "Tab adds a child", run: add("child", "Budget") },
  { key: "Enter", caption: "Enter adds the next idea", run: add("sibling", "Packing") },
  { key: "←", caption: "Arrows move between ideas", run: select("Kyoto") },
  { key: "Space", caption: "Space folds a branch", run: toggle },
  { key: "Space", caption: "Space opens it again", run: toggle },
]

function startMap(): MindMap {
  return {
    id: "demo",
    title: "Trip to Japan",
    rootId: "trip",
    nodes: { trip: { id: "trip", parentId: null, childIds: [], text: "Trip to Japan", collapsed: false } },
    updatedAt: 0,
  }
}

function finalBounds(): Bounds {
  const store = createEditorStore(startMap())
  for (const step of STEPS) step.run(store)
  const { bounds } = computeLayout(store.getState().map, () => ({ width: 120, height: 38 }))
  return { left: bounds.left - 24, top: bounds.top - 24, right: bounds.right + 24, bottom: bounds.bottom + 24 }
}

function createDemo(onStep: (step: Step | null, index: number) => void) {
  const store = createEditorStore(startMap())
  let index = -1
  let timer: ReturnType<typeof setTimeout> | undefined
  let playing = false

  const schedule = (delay: number) => {
    clearTimeout(timer)
    timer = setTimeout(tick, delay)
  }

  function tick() {
    if (!playing) return
    index++
    if (index >= STEPS.length) {
      store.getState().load(startMap())
      index = -1
      onStep(null, -1)
      schedule(900)
      return
    }
    const step = STEPS[index]!
    step.run(store)
    onStep(step, index)
    schedule(index === STEPS.length - 1 ? 2600 : 1100)
  }

  return {
    store,
    play() {
      if (playing) return
      playing = true
      schedule(index < 0 ? 700 : 1100)
    },
    pause() {
      playing = false
      clearTimeout(timer)
    },
    finish() {
      this.pause()
      store.getState().load(startMap())
      for (const step of STEPS) step.run(store)
      index = STEPS.length - 1
    },
    get playing() {
      return playing
    },
  }
}

export { createDemo, finalBounds, STEPS }
export type { Key, Step }
