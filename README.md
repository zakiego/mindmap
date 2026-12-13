# Mindmap

An open-source mindmap you drive with the keyboard or the mouse. Type a thought, press Tab for a child, Enter for a sibling, drag a node onto another to move it. It runs in your browser and as a desktop app on macOS, Windows and Linux.

[Website](https://mindmap.zakiego.com) · [Docs](https://mindmap.zakiego.com/docs) · [Changelog](https://mindmap.zakiego.com/docs/changelog)

> [!NOTE]
> Mindmap is experimental and still early. Things may change between releases, so keep a copy of any map you care about.

![Mindmap: a mindmap you build with your keyboard, with a small map and the Tab, Enter and Space keys](apps/web/public/og.png)

Your maps never leave your device. The web app keeps them in the browser, and the desktop app saves them as `.mindmap` files wherever you choose. There's no account and no server that stores them.

## Features

- Keyboard editing: Tab adds a branch, Enter adds the next idea, the arrows move between ideas, Space folds a branch, and Option with the arrows rearranges them.
- Mouse editing too: drag an idea onto another to move it, plus a toolbar and a right-click menu for every action.
- Undo and redo for every change.
- Three looks per map (Branches, Cards and Outline), in light and dark.
- Maps save themselves. Export and import `.mindmap` files, which are plain JSON.
- A desktop app with Open, Save, recent files, recovery copies and in-app updates.

## How it works

`packages/editor` is the whole editor: the map model, the layout, the canvas and the keys. The web app and the desktop app both mount it and only differ in where maps are stored.

```
packages/
  editor/     React + ui-sdk mindmap editor
apps/
  web/        Vite app: the editor at /app (and the old landing at /), deploys to Cloudflare Workers
  desktop/    MyGo desktop app (web template) that mounts the same editor
  site/       the website and docs (Next.js, Fumadocs)
```

## Quick start

Open [mindmap.zakiego.com/app](https://mindmap.zakiego.com/app) and start typing. For the desktop app, download it from the [latest release](https://github.com/zakiego/mindmap/releases/latest). The [quick start](https://mindmap.zakiego.com/docs) walks through your first map.

## Configuration

There's nothing to configure. The theme and the look of each map are picked in the editor's top bar.

## Deployment

Every push to `main` builds and deploys `apps/web` through Cloudflare Workers Builds. There's no GitHub Actions workflow for it.

The Worker's settings live in `apps/web/cloudflare.config.ts`, since the Cloudflare Vite plugin 2 no longer reads `wrangler.jsonc`. Workers Builds runs the `build` script in `apps/web`, then its `deploy` script, which ships the build output with `cf deploy --prebuilt`.

Pushing a tag like `v0.2.0` (matching `version` in `apps/desktop/mygo.config.ts`) builds macOS (universal), Windows and Linux and publishes them as a GitHub Release, which installed apps pick up as an update. The builds aren't signed yet, so macOS asks you to right-click the app and choose Open the first time, and Windows SmartScreen shows "More info, Run anyway". Releases are cut with `node scripts/release.ts`, see `AGENTS.md`.

`apps/site` builds to a static folder (`apps/site/out`) and isn't deployed yet.

## Development

Needs Node 24 and pnpm (the version is pinned in `package.json`).

```bash
pnpm install
pnpm dev         # web app
pnpm dev:site    # website and docs
pnpm typecheck
pnpm test
pnpm build
```

`apps/desktop` is a [MyGo](https://mygo.run) app on its web template. It's part of the pnpm workspace: MyGo's CLI (`mygo-cli`) runs fine through pnpm, so Bun isn't needed. MyGo needs Go 1.27 or newer; with an older Go, set `GOTOOLCHAIN=auto` and Go downloads the right toolchain.

```bash
cd apps/desktop
pnpm run dev        # live reload in a desktop window
pnpm run generate   # rebuild src/mygo.ts after changing a bound Go method
pnpm test           # go vet and go test
pnpm run build      # .app and .dmg in build/
```

Each window shows one `.mindmap` file. File > New, Open, Open Recent, Save and Save As come from MyGo's documents, which also autosave and keep recovery copies.

## Contributing

Bug reports and small fixes are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) has the setup and the conventions, and the [code of conduct](CODE_OF_CONDUCT.md) applies. Report a vulnerability privately, the way [SECURITY.md](SECURITY.md) describes.

## License

[MIT](LICENSE)
