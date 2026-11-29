import { nearestInDirection } from "@ui-sdk/core"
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

function add(kind: "child" | "sibling", text: string) {
  return (store: EditorStore) => {
    const state = store.getState()
    const from = state.selectedId ?? state.map.rootId
    state.dispatch(kind === "child" ? addChild(state.map, from, text) : addSibling(state.map, from, text))
  }
}

const ESTIMATE = { width: 120, height: 38 }
const DIRECTIONS = { "←": [-1, 0], "→": [1, 0] } as const

function arrow(key: "←" | "→") {
  return (store: EditorStore) => {
    const state = store.getState()
    const { boxes, order } = computeLayout(state.map, () => ESTIMATE)
    const rect = (id: string) => {
      const box = boxes[id]!
      return { left: box.x, top: box.y, right: box.x + box.width, bottom: box.y + box.height }
    }
    const from = state.selectedId ?? state.map.rootId
    const candidates = order.filter((id) => id !== from).map((id) => ({ key: id, rect: rect(id) }))
    const next = nearestInDirection(rect(from), candidates, DIRECTIONS[key])
    if (next) state.select(next)
  }
}

const toggle = (store: EditorStore) => {
  const state = store.getState()
  if (state.selectedId) state.dispatch(toggleCollapse(state.map, state.selectedId))
}

const MOVE = "Arrows move between ideas"

const STEPS: Step[] = [
  { key: "Tab", caption: "Tab adds a branch", run: add("child", "Tokyo") },
  { key: "Enter", caption: "Enter adds the next idea", run: add("sibling", "Kyoto") },
  { key: "Enter", caption: "Enter adds the next idea", run: add("sibling", "Osaka") },
  { key: "←", caption: MOVE, run: arrow("←") },
  { key: "←", caption: MOVE, run: arrow("←") },
  { key: "Tab", caption: "Tab adds a branch", run: add("child", "Temples") },
  { key: "Enter", caption: "Enter adds the next idea", run: add("sibling", "Tea house") },
  { key: "→", caption: MOVE, run: arrow("→") },
  { key: "Space", caption: "Space folds a branch", run: toggle },
  { key: "Space", caption: "Space opens it again", run: toggle },
  { key: "→", caption: MOVE, run: arrow("→") },
  { key: "Tab", caption: "Tab adds a branch", run: add("child", "Budget") },
  { key: "Enter", caption: "Enter adds the next idea", run: add("sibling", "Packing") },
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

function finalBounds(trim = 0): Bounds {
  const store = createEditorStore(startMap())
  for (const step of STEPS) step.run(store)
  const { bounds } = computeLayout(store.getState().map, () => ESTIMATE)
  const cut = (bounds.right - bounds.left) * trim
  return { left: bounds.left - 24 + cut, top: bounds.top - 24, right: bounds.right + 24 - cut, bottom: bounds.bottom + 24 }
}

const RESET_FADE = 220

function createDemo(onStep: (step: Step | null, index: number) => void, onFade: (fading: boolean) => void = () => {}) {
  const store = createEditorStore(startMap())
  let index = -1
  let timer: ReturnType<typeof setTimeout> | undefined
  let playing = false
  let fading = false

  const schedule = (delay: number) => {
    clearTimeout(timer)
    timer = setTimeout(tick, delay)
  }

  function tick() {
    if (!playing) return
    if (fading) {
      fading = false
      store.getState().load(startMap())
      index = -1
      onStep(null, -1)
      onFade(false)
      schedule(900)
      return
    }
    if (index + 1 >= STEPS.length) {
      fading = true
      onFade(true)
      schedule(RESET_FADE)
      return
    }
    index++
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
      fading = false
      onFade(false)
      store.getState().load(startMap())
      for (const step of STEPS) step.run(store)
      index = STEPS.length - 1
    },
    get playing() {
      return playing
    },
    get finished() {
      return index === STEPS.length - 1
    },
  }
}

export { createDemo, finalBounds, STEPS }
export type { Key, Step }
