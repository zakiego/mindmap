import { readFile, writeFile } from "node:fs/promises"
import { resolve } from "node:path"
import react from "@vitejs/plugin-react"
import { createServer } from "vite"

const root = resolve(import.meta.dirname, "..")
const page = resolve(root, ".cloudflare/output/v1/workers/default/assets/index.html")

const server = await createServer({
  root,
  configFile: false,
  plugins: [react()],
  logLevel: "error",
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: "custom",
})

try {
  const { render } = await server.ssrLoadModule("/src/landing/render.tsx")
  const html = await readFile(page, "utf8")
  const marker = '<div id="root"></div>'
  if (!html.includes(marker)) throw new Error(`No ${marker} in ${page}`)
  await writeFile(page, html.replace(marker, `<div id="root">${render()}</div>`))
  console.log("Prerendered the landing page")
} finally {
  await server.close()
}
