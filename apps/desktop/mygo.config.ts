import { defineConfig } from "mygo-cli";

export default defineConfig({
  name: "Mindmap",
  identifier: "com.zakiego.mindmap",
  version: "0.2.0",
  copyright: "© 2026 Zakiego",
  devUrl: "http://localhost:5173",
  devCommand: "pnpm run dev:web",
  buildCommand: "pnpm run build:web",
  frontendDist: "dist",
  bindings: "src/mygo.ts",
  out: "build",
  updates: {
    publicKey: "iSkrzJlhr8XK3G/9wMDbP1KDadALU+nrLxFyrdIfvDI=",
    github: "zakiego/mindmap",
  },
  fileAssociations: [{ ext: ["mindmap"], name: "Mindmap", mimeType: "application/vnd.mindmap+json" }],
});
