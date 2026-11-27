# Mindmap: plan

A web mindmap you drive with the keyboard or the mouse. Type a thought, press Tab for a child, Enter for a sibling, drag a node onto another to move it. It runs in the browser and saves on its own.

## Decisions

| Area | Choice | Why |
| --- | --- | --- |
| Framework | Vite + React 19 + TypeScript | ui-sdk's React package needs React 19. Vite is what the Cloudflare plugin builds with |
| UI | `@ui-sdk/react` + `@ui-sdk/core` (check `npm view` before pinning, was `0.1.0-beta.17` on 2026-11-28) | New project, so `zaki-design-ui` section 0.9 picks ui-sdk. It ships Canvas, `createConnect`, Dragging, Selection and Trees |
| State | One small store (TanStack Store or Zustand, pick with `pick-ui-library`) holding the node tree, plus a command-based undo stack | ui-sdk has no state layer. Commands keep undo/redo exact and testable |
| Persistence v1 | IndexedDB autosave, JSON export and import | No accounts, no server, nothing to break |
| Persistence v2 (later) | D1 for share links | Only after v1 feels right |
| Hosting | Cloudflare Workers static assets on Zakiego Lab (`cf-zakiego-lab`), `@cloudflare/vite-plugin`, Workers Builds connected to the repo | Auto-deploy on push, no GitHub Actions |
| Domain | `mindmap.zakiego.com` | zakiego.com zone lives on Zakiego Lab |
| Look | `TASTE.md`: Cloudflare dashboard leads (it's an app screen), Linear for type, spacing and motion. Light and dark | |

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

Layout is computed, not stored: a left-to-right tree layout (root in the middle, branches split left and right) from `nodes`, plus an optional manual `offset` per node. Edges come from `parentId`, so there are no separate edge records to keep in sync.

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

1. Map: the canvas, a slim top bar (map title, undo, redo, fit, export, theme). No sidebar in v1.
2. Maps list: a dropdown from the title (ui-sdk Menu or Combobox): open, new, rename, delete.
3. Empty state: one root node already focused and in edit mode. No onboarding text.

## Phases

Each phase ends with typecheck and tests green, and is one or more atomic commits.

1. Scaffold. Vite + React + TS, ui-sdk, `@layer ui-sdk;`, Cloudflare Vite plugin, `wrangler.jsonc`, theme script with `data-cfasync="false"`. Deploy the empty shell to `mindmap.zakiego.com` through Workers Builds.
2. Store. Data model, commands, undo/redo, IndexedDB save and load, export and import. Unit tests for every command and its undo.
3. Canvas. ui-sdk Canvas with pan, zoom and fit. Tree layout. Nodes and curved edges rendered from the store.
4. Explore (stop here). `/zd` Explore on the node plus edge look: 3 variants on distinct axes behind the picker. Wait for the pick.
5. Build. The kept variant, editing, keyboard map, Selection, drag to reparent, collapse, toolbar, context menu, maps list.
6. Motion, review, fix. The full `/zd` Motion and Review phases, `break-ui` with worst-case maps (500 nodes, a 300-character node, emoji and Arabic text, 15 levels deep, one node), ui-sdk agent test.
7. Ship. Title, favicon set, OG image, check the live site for the first-frame theme. Before and after evidence.

## Risks

- ui-sdk is beta. If a behavior doesn't do what the docs say, write a small test, work around it, and list it in the report.
- Trees is thin: it gives visible rows and ARIA levels, and we track expanded keys ourselves. Drag to reparent is ours to build on top of Dragging.
- 500+ nodes: render only what's in view if the canvas drops frames. Measure first.

## Done when

- `mindmap.zakiego.com` serves the app, and a push to `main` redeploys it.
- A map survives a reload, and export then import gives back the same map.
- Every action in the table above works by keyboard and by mouse, and undo reverts each one.
- `/zd` report shows `review-animations` Approve, `break-ui` ran, and Review ran in a fresh subagent.
