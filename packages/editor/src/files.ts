import { parseMap, serializeMap } from "./model/file"
import { mapTitle } from "./model/map"
import type { MindMap } from "./model/types"

function fileName(title: string) {
  const slug = title
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
  return `${slug || "mindmap"}.mindmap`
}

function downloadMap(map: MindMap) {
  const url = URL.createObjectURL(new Blob([serializeMap(map)], { type: "application/json" }))
  const link = Object.assign(document.createElement("a"), { href: url, download: fileName(mapTitle(map)) })
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function pickMapFile(): Promise<MindMap | null> {
  return new Promise((resolve, reject) => {
    const input = Object.assign(document.createElement("input"), {
      type: "file",
      accept: ".mindmap,application/json",
    })
    input.addEventListener("change", async () => {
      const file = input.files?.[0]
      if (!file) return resolve(null)
      try {
        resolve(parseMap(await file.text()))
      } catch (error) {
        reject(error)
      }
    })
    input.addEventListener("cancel", () => resolve(null))
    input.click()
  })
}

export { downloadMap, fileName, pickMapFile }
