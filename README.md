# Mindmap

An open-source mindmap you drive with the keyboard or the mouse. Type a thought, press Tab for a child, Enter for a sibling, drag a node onto another to move it.

Live at [mindmap.zakiego.com](https://mindmap.zakiego.com). The editor is at [/app](https://mindmap.zakiego.com/app).

## Layout

```
apps/
  web/        Vite app: landing at /, editor at /app, deploys to Cloudflare Workers
  desktop/    MyGo desktop app (web template) that mounts the same editor
packages/
  editor/     React + ui-sdk mindmap editor
```

## Develop

Needs Node 24 and pnpm (the version is pinned in `package.json`).

```bash
pnpm install
pnpm dev         # web app
pnpm typecheck
pnpm test
pnpm build
```

## Desktop app

`apps/desktop` is a [MyGo](https://mygo.run) app on its web template. It's part of the pnpm workspace: MyGo's CLI (`mygo-cli`) runs fine through pnpm, so Bun isn't needed. MyGo needs Go 1.27 or newer; with an older Go, set `GOTOOLCHAIN=auto` and Go downloads the right toolchain.

```bash
cd apps/desktop
pnpm run dev        # live reload in a desktop window
pnpm run generate   # rebuild src/mygo.ts after changing a bound Go method
pnpm test           # go vet and go test
pnpm run build      # .app and .dmg in build/
```

Each window shows one `.mindmap` file. File > New, Open, Open Recent, Save and Save As come from MyGo's documents, which also autosave and keep recovery copies.

Pushing a tag like `v0.1.0` (matching `version` in `apps/desktop/mygo.config.ts`) builds macOS (universal), Windows and Linux and publishes them as a GitHub Release. The builds aren't signed yet, so macOS asks you to right-click the app and choose Open the first time, and Windows SmartScreen shows "More info, Run anyway".

## Deploy

Every push to `main` builds and deploys `apps/web` through Cloudflare Workers Builds. There's no GitHub Actions workflow for the site.

## License

[MIT](LICENSE)
