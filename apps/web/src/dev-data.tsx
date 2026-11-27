import { createMap, createMemoryStorage, type MindMap } from "@mindmap/editor"
import { deepMap, hugeMap, oneNodeMap, worstCaseMap } from "@mindmap/editor/fixtures"
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control"
import "./dev-data.css"

const FIXTURES: Record<string, { label: string; map: () => MindMap }> = {
  worst: { label: "Worst case", map: worstCaseMap },
  deep: { label: "15 deep", map: () => deepMap(15) },
  huge: { label: "500 nodes", map: () => hugeMap(500) },
  one: { label: "One node", map: oneNodeMap },
  empty: { label: "Empty", map: () => createMap() },
}

function devFixture() {
  const key = new URLSearchParams(location.search).get("data")
  const fixture = key ? FIXTURES[key] : undefined
  if (!fixture) return null
  const map = fixture.map()
  return { map, storage: createMemoryStorage([map]) }
}

function DevDataSwitch() {
  const current = new URLSearchParams(location.search).get("data") ?? "demo"
  return (
    <SegmentedControl
      aria-label="Test data"
      data-dev-data=""
      defaultValue={current}
      onValueChange={(value) => {
        const url = new URL(location.href)
        if (value === "demo" || value === null) url.searchParams.delete("data")
        else url.searchParams.set("data", String(value))
        location.assign(url)
      }}
    >
      <SegmentedControlIndicator />
      <SegmentedControlItem value="demo">Demo data</SegmentedControlItem>
      {Object.entries(FIXTURES).map(([key, fixture]) => (
        <SegmentedControlItem key={key} value={key}>
          {fixture.label}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  )
}

export { DevDataSwitch, devFixture }
