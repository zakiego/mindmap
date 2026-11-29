# Mindmap

An open-source mindmap you drive with the keyboard or the mouse. Type a thought, press Tab for a child, Enter for a sibling, drag a node onto another to move it. It ships three ways from one codebase: a landing page, a web app, and a desktop app.

## Users

- Audience: people who think in outlines and want to move fast, most of them on a keyboard.
- Primary task: get a thought down and restructure it without leaving the keys.

## Surfaces

- Web app (`apps/web`, under `/app` on mindmap.zakiego.com): the editor, with maps saved in the browser. `noindex`.
- Desktop app (`apps/desktop`): the same editor in a MyGo window on macOS, Windows and Linux, one `.mindmap` file per window, with in-app updates from GitHub Releases.
- Public site (`apps/site`): the landing page at `/` and the docs under `/docs`. See `docs/site-contract.md`. Until the domain moves, `apps/web` still serves the old landing page at `/`.

## Product truth

- Every action is also reachable from a small toolbar and a right-click menu (ui-sdk Toolbar and ContextMenu), so nothing is keyboard-only or mouse-only.
- Maps never leave the device: IndexedDB in the browser, `.mindmap` files on the desktop. No account and no server storage.
- A `.mindmap` file is JSON with a `version` and the map. Opening one checks it first and refuses a broken tree.
- Three looks per map: Branches (the default), Cards and Outline. Light and dark themes.
- The desktop builds aren't signed yet. Updates are signed with the release key and checked before they install.

## Visual authority

The editor follows `docs/ui-contract.md` and its own tokens in `packages/editor/src/tokens.css`. The public site follows `docs/style/ui.md`.
