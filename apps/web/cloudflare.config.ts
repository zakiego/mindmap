import { defineConfig } from "cf/config"

export default defineConfig({
  worker: {
    name: "mindmap",
    compatibilityDate: "2026-11-27",
    assets: {
      htmlHandling: "drop-trailing-slash",
      notFoundHandling: "404-page",
    },
    domains: ["mindmap.zakiego.com"],
    workersDev: true,
    previewUrls: false,
  },
})
