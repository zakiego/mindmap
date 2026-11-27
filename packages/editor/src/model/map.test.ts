import { createMap, mapTitle } from "./map"

test("the title falls back to the root's first line, then a default", () => {
  expect(mapTitle(createMap("Trip", "Japan"))).toBe("Trip")
  expect(mapTitle(createMap("", "Japan\nin spring"))).toBe("Japan")
  expect(mapTitle(createMap("", "  "))).toBe("Untitled map")
})
