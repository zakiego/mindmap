import { expect, test } from "vitest"
import { createDemo, STEPS } from "./demo"

test("every demo step lands where the real key would", () => {
  const demo = createDemo(() => {})
  const selected = () => {
    const state = demo.store.getState()
    return state.selectedId ? state.map.nodes[state.selectedId]?.text : null
  }
  const path = STEPS.map((step) => {
    step.run(demo.store)
    return `${step.key} ${selected()}`
  })
  expect(path).toEqual([
    "Tab Tokyo",
    "Enter Kyoto",
    "Enter Osaka",
    "← Trip to Japan",
    "← Kyoto",
    "Tab Temples",
    "Enter Tea house",
    "→ Kyoto",
    "Space Kyoto",
    "Space Kyoto",
    "→ Trip to Japan",
    "Tab Budget",
    "Enter Packing",
  ])
})

test("finish shows the whole map", () => {
  const demo = createDemo(() => {})
  demo.finish()
  const texts = Object.values(demo.store.getState().map.nodes).map((node) => node.text)
  expect(texts).toEqual(
    expect.arrayContaining(["Tokyo", "Kyoto", "Osaka", "Temples", "Tea house", "Budget", "Packing"]),
  )
})
