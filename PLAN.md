# Mindmap: plan

An open-source mindmap you drive with the keyboard or the mouse. Type a thought, press Tab for a child, Enter for a sibling, drag a node onto another to move it. It ships three ways from one codebase: a landing page, a web app, and a desktop app.

## Decisions

| Area | Choice | Why |
| --- | --- | --- |
| License | MIT, public repo `github.com/zakiego/mindmap` | Open source from day one |
| Repo shape | pnpm workspace monorepo (see Layout) | Web and desktop share one editor package |
| Framework | Vite + React 19 + TypeScript | ui-sdk's React package needs React 19. Vite builds both the web app and the MyGo frontend |
| UI | `@ui-sdk/react` + `@ui-sdk/core` (check `npm view` before pinning, was `0.1.0-beta.17` on 2026-11-28) | New project, so `zaki-design-ui` section 0.9 picks ui-sdk. It ships Canvas, `createConnect`, Dragging, Selection and Trees |
| State | One small store (TanStack Store or Zustand, pick with `pick-ui-library`) for the node tree, plus a command-based undo stack | ui-sdk has no state layer. Commands keep undo/redo exact and testable |
| Storage | A `Storage` interface in the editor package. Web: IndexedDB autosave plus JSON export and import. Desktop: `.mindmap` files on disk through Go bindings | Same editor, different place to save |
| Desktop | MyGo web template (`mygo` skill), wrapping the same React + ui-sdk editor | ui-sdk can't run in MyGo's native `ui` template. Measured ~160 MB at rest for React + ui-sdk |
| Hosting | Cloudflare Workers static assets on Zakiego Lab (`cf-zakiego-lab`), `@cloudflare/vite-plugin`, Workers Builds connected to the repo | Auto-deploy on push |
| Domain | `mindmap.zakiego.com`: landing at `/`, web app at `/app` | One site, one deploy |
| Desktop releases | GitHub Releases, built by a GitHub Actions workflow on a version tag (macOS universal, Windows, Linux) | Free on a public repo. Unsigned in v1 |
| Look | `TASTE.md`: Linear leads the landing page, Cloudflare dashboard leads the app. Light and dark | |

## Layout

```
apps/
  web/        Vite app: landing at /, editor at /app, deploys to Cloudflare
  desktop/    MyGo web template: Go main + bindings, Vite frontend that mounts the editor
packages/
  editor/     React + ui-sdk mindmap editor, store, commands, layout, Storage interface
```

Try running `mygo-cli` through pnpm first, so the whole repo is one pnpm workspace. If MyGo really needs Bun, keep `apps/desktop` outside the pnpm workspace and import `packages/editor` through a Vite alias, with React deduped. Write down which one worked in the README.

MyGo needs Go 1.27+. This machine has Go 1.25, so every `go` command runs with `GOTOOLCHAIN=auto`.

## Data model

```ts
type NodeId = string

type MindNode = {
  id: NodeId
  parentId: NodeId | null
  childIds: NodeId[]
  text: string
  collapsed: boolean
  offset?: { x: number; y: number }
}

type MindMap = {
  id: string
  title: string
  rootId: NodeId
  nodes: Record<NodeId, MindNode>
  updatedAt: number
}
```

Layout is computed, not stored: a left-to-right tree layout (root in the middle, branches split left and right) from `nodes`, plus an optional manual `offset` per node. Edges come from `parentId`, so there are no separate edge records to keep in sync. A `.mindmap` file is this object as JSON with a `version` field.

Undo: every change is a command (`addChild`, `addSibling`, `edit`, `delete`, `move`, `reparent`, `toggleCollapse`) with `do` and `undo`. Cap the stack at 200. Typing in one node merges into one command per edit session.

## Interactions

| Input | Result |
| --- | --- |
| Tab | Add child, start editing it |
| Enter | Add sibling below (on the root: add child) |
| Typing on a selected node, or F2 | Edit text. Enter or Escape ends editing |
| Arrow keys | Move selection to the nearest node in that direction |
| Space | Collapse or expand |
| Delete / Backspace | Delete node and its subtree (undoable) |
| Cmd+Z, Shift+Cmd+Z | Undo, redo |
| Drag node onto another | Reparent, with a drop preview line |
| Drag empty canvas, scroll, pinch | Pan and zoom (ui-sdk Canvas) |
| `0` / `+` / `-` | Fit, zoom in, zoom out (ui-sdk Canvas keys) |

Every action is also reachable from a small toolbar and a right-click menu (ui-sdk Toolbar and ContextMenu), so nothing is keyboard-only or mouse-only.

## Screens

1. Landing (`/`): short headline, one sentence, a primary "Open the app" button, a "Download for Mac" link (with Windows and Linux next to it), a GitHub link. The hero is the real editor building a map on a loop. Rich hero per `TASTE.md` (framed stage, ornaments), no eyebrow pill, no gradient words, headline without a period. Below the hero, at most three short sections (keyboard flow, desktop app, open source).
2. Editor (`/app` and the desktop window): the canvas, a slim top bar (map title, undo, redo, fit, export, theme). No sidebar in v1.
3. Maps list: a dropdown from the title (ui-sdk Menu or Combobox): open, new, rename, delete. On desktop it lists recent files and adds Open and Save As.
4. Empty state: one root node already focused and in edit mode. No onboarding text.
5. Desktop menu bar: File (New, Open, Save, Save As, recent), Edit (Undo, Redo), View (Fit, zoom).

## Phases

Each phase ends with typecheck and tests green, and is one or more atomic commits pushed to `main`.

1. Scaffold. pnpm workspace, `packages/editor`, `apps/web` (Vite + React + TS, ui-sdk, `@layer ui-sdk;`, Cloudflare Vite plugin, `wrangler.jsonc`, theme script with `data-cfasync="false"`). Deploy the empty shell to `mindmap.zakiego.com` through Workers Builds. README, LICENSE (MIT, already in the repo).
2. Store. Data model, commands, undo/redo, `Storage` interface, IndexedDB storage, export and import. Unit tests for every command and its undo.
3. Canvas. ui-sdk Canvas with pan, zoom and fit. Tree layout. Nodes and curved edges rendered from the store.
4. Explore the editor (stop here). `/zd` Explore on the node and edge look: 3 variants on distinct axes behind the picker. Wait for the pick.
5. Build the editor. The kept variant, editing, keyboard map, Selection, drag to reparent, collapse, toolbar, context menu, maps list.
6. Motion, review, fix for the editor. The full `/zd` Motion and Review phases, `break-ui` with worst-case maps (500 nodes, a 300-character node, emoji and Arabic text, 15 levels deep, one node), ui-sdk agent test.
7. Desktop. `apps/desktop` from the MyGo web template (read the `mygo` skill and the pinned module docs first). Mount the editor, file `Storage` through bound Go methods (open, save, save as, recent files, guarded by a `sync.Mutex`), the menu bar, window state. Go tests for the bindings. Build the macOS app, run `measure.sh` and record the numbers. Add the release workflow.
8. Explore the landing hero (stop here). `/zd` Explore on the hero: 3 variants behind the picker. Wait for the pick.
9. Build the landing and ship. The kept hero, the sections below, download links pointing at the latest GitHub Release. Full `/zd` Motion, Review and Ship (`SHIP.md`: meta tags, OG image, favicon set, sitemap, robots). The landing must be real prerendered HTML, not an empty SPA shell. Check the live site for the first-frame theme. Before and after evidence.

## Risks

- ui-sdk is beta. If a behavior doesn't do what the docs say, write a small test, work around it, and list it in the report.
- Trees is thin: it gives visible rows and ARIA levels, and we track expanded keys ourselves. Drag to reparent is ours to build on top of Dragging.
- 500+ nodes: render only what's in view if the canvas drops frames. Measure first.
- MyGo is 0.x and changes between minors. Read the docs that ship with the pinned module, not memory.
- Unsigned desktop builds trigger Gatekeeper and SmartScreen warnings. The download section says how to open them. Signing comes later.

## Done when

- `mindmap.zakiego.com` serves the landing, `/app` serves the editor, and a push to `main` redeploys both.
- A map survives a reload on web, and a `.mindmap` file round-trips on desktop. Export then import gives back the same map.
- Every action in the interactions table works by keyboard and by mouse, on web and desktop, and undo reverts each one.
- A version tag produces a GitHub Release with macOS, Windows and Linux builds.
- `/zd` reports show `review-animations` Approve, `break-ui` ran, and Review ran in a fresh subagent.
