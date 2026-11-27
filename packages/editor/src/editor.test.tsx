import { settle } from "@ui-sdk/core/testing"
import { act, fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { Editor } from "./editor"
import { addChild } from "./model/commands"
import { createMap } from "./model/map"
import { createMemoryStorage } from "./model/storage"
import { createEditorStore } from "./model/store"

function setup(build = true) {
  const map = createMap("Trip", build ? "Japan" : "")
  const store = createEditorStore(map)
  if (build) {
    store.getState().dispatch(addChild(store.getState().map, map.rootId, "Tokyo"))
    store.getState().dispatch(addChild(store.getState().map, map.rootId, "Kyoto"))
    store.getState().select(map.rootId)
  }
  const storage = createMemoryStorage([map])
  const user = userEvent.setup()
  const view = render(<Editor store={store} storage={storage} />)
  const node = (name: string) => screen.getByRole("treeitem", { name })
  return { store, storage, user, view, node, rootId: map.rootId }
}

async function wait() {
  await act(() => settle())
}

test("renders the map as a named tree with one edge per child", () => {
  const { view, node } = setup()
  expect(screen.getByRole("tree", { name: "Mind map" })).toBeInTheDocument()
  expect(node("Japan")).toHaveAttribute("aria-level", "1")
  expect(node("Tokyo")).toHaveAttribute("aria-level", "2")
  expect(view.container.querySelectorAll('[data-slot="mindmap-edges"] path')).toHaveLength(2)
})

test("Tab adds a child and edits it, Enter commits and returns focus", async () => {
  const { user, node } = setup()
  node("Japan").focus()
  await user.keyboard("{Tab}")
  const input = screen.getByRole("textbox", { name: "Node text" })
  expect(input).toHaveFocus()
  await user.type(input, "Osaka{Enter}")
  expect(node("Osaka")).toHaveFocus()
  expect(node("Osaka")).toHaveAttribute("aria-level", "2")
})

test("typing on a node starts editing with that character", async () => {
  const { user, node } = setup()
  node("Tokyo").focus()
  await user.keyboard("S")
  const input = screen.getByRole("textbox", { name: "Node text" })
  expect(input).toHaveValue("S")
  await user.type(input, "hinjuku{Escape}")
  expect(node("Shinjuku")).toHaveFocus()
})

test("Enter adds a sibling under the same parent", async () => {
  const { user, node } = setup()
  node("Tokyo").focus()
  await user.keyboard("{Enter}")
  await user.type(screen.getByRole("textbox", { name: "Node text" }), "Nara{Enter}")
  expect(node("Nara")).toHaveAttribute("aria-level", "2")
  expect(node("Nara")).toHaveAttribute("aria-posinset", "2")
})

test("Delete removes a node and Cmd+Z brings it back", async () => {
  const { user, node } = setup()
  node("Kyoto").focus()
  await user.keyboard("{Delete}")
  expect(screen.queryByRole("treeitem", { name: "Kyoto" })).not.toBeInTheDocument()
  await user.keyboard("{Control>}z{/Control}")
  expect(node("Kyoto")).toBeInTheDocument()
})

test("Space collapses a branch and shows how many nodes it hides", async () => {
  const { user, node } = setup()
  node("Japan").focus()
  await user.keyboard(" ")
  expect(screen.queryByRole("treeitem", { name: "Tokyo" })).not.toBeInTheDocument()
  expect(node("Japan")).toHaveAttribute("aria-expanded", "false")
  await user.keyboard(" ")
  expect(node("Japan")).toHaveAttribute("aria-expanded", "true")
})

test("arrow keys move focus to the node on that side", async () => {
  const { user, node } = setup()
  node("Japan").focus()
  await user.keyboard("{ArrowRight}")
  expect(node("Tokyo")).toHaveFocus()
  await user.keyboard("{ArrowLeft}")
  expect(node("Japan")).toHaveFocus()
  await user.keyboard("{ArrowLeft}")
  expect(node("Kyoto")).toHaveFocus()
})

test("Alt+arrows reorder by keyboard", async () => {
  const { user, node, store } = setup()
  node("Japan").focus()
  await user.keyboard("{Tab}")
  await user.type(screen.getByRole("textbox", { name: "Node text" }), "Osaka{Enter}")
  await user.keyboard("{Alt>}{ArrowUp}{/Alt}")
  expect(node("Osaka")).toHaveAttribute("aria-posinset", "2")
  expect(store.getState().past.at(-1)?.command.type).toBe("reparent")
})

test("the right-click menu runs actions on the selected node", async () => {
  const { user, node } = setup()
  await user.pointer({ keys: "[MouseLeft]", target: node("Tokyo") })
  fireEvent.contextMenu(node("Tokyo"))
  await wait()
  const menu = screen.getByRole("menu")
  expect(within(menu).getByRole("menuitem", { name: /Delete/ })).not.toHaveAttribute("aria-disabled")
  await user.click(within(menu).getByRole("menuitem", { name: /Add child/ }))
  expect(screen.getByRole("textbox", { name: "Node text" })).toBeInTheDocument()
})

test("the root can't be deleted from the menu", async () => {
  const { user, node } = setup()
  await user.pointer({ keys: "[MouseLeft]", target: node("Japan") })
  fireEvent.contextMenu(node("Japan"))
  await wait()
  expect(within(screen.getByRole("menu")).getByRole("menuitem", { name: /Delete/ })).toHaveAttribute(
    "aria-disabled",
    "true",
  )
})

test("toolbar undo and redo follow the stack", async () => {
  const { user, node } = setup()
  const undo = screen.getByRole("button", { name: "Undo" })
  const redo = screen.getByRole("button", { name: "Redo" })
  expect(redo).toHaveAttribute("aria-disabled", "true")
  await user.click(undo)
  expect(screen.queryByRole("treeitem", { name: "Kyoto" })).not.toBeInTheDocument()
  expect(redo).not.toHaveAttribute("aria-disabled")
  await user.click(redo)
  expect(node("Kyoto")).toBeInTheDocument()
})

test("the look menu switches the map's look", async () => {
  const { user, view, store } = setup()
  const editor = view.container.querySelector('[data-slot="mindmap-editor"]')!
  expect(editor).toHaveAttribute("data-look", "branches")
  await user.click(screen.getByRole("button", { name: "Look" }))
  await wait()
  await user.click(screen.getByRole("menuitemradio", { name: "Outline" }))
  expect(editor).toHaveAttribute("data-look", "outline")
  expect(store.getState().map.look).toBe("outline")
})

test("a new empty map starts with the root in edit mode", () => {
  setup(false)
  expect(screen.getByRole("textbox", { name: "Node text" })).toHaveFocus()
})

test("rename from the maps menu", async () => {
  const { user, store } = setup()
  await user.click(screen.getByRole("button", { name: "Trip, maps" }))
  await wait()
  await user.click(screen.getByRole("menuitem", { name: "Rename…" }))
  await wait()
  const input = screen.getByRole("textbox", { name: "Name" })
  await user.clear(input)
  await user.type(input, "Japan 2027{Enter}")
  expect(store.getState().map.title).toBe("Japan 2027")
})

test("delete map asks first, then opens a fresh map", async () => {
  const { user, store, storage } = setup()
  const oldId = store.getState().map.id
  await user.click(screen.getByRole("button", { name: "Trip, maps" }))
  await wait()
  await user.click(screen.getByRole("menuitem", { name: "Delete map…" }))
  await wait()
  await user.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Cancel" }))
  expect(store.getState().map.id).toBe(oldId)

  await user.click(screen.getByRole("button", { name: "Trip, maps" }))
  await wait()
  await user.click(screen.getByRole("menuitem", { name: "Delete map…" }))
  await wait()
  await user.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Delete map" }))
  await wait()
  expect(store.getState().map.id).not.toBe(oldId)
  expect(await storage.load(oldId)).toBeNull()
})

test("a host can supply its own maps menu", async () => {
  const map = createMap("Trip", "Japan")
  const store = createEditorStore(map)
  const chosen: string[] = []
  const user = userEvent.setup()
  render(
    <Editor
      store={store}
      exportLabel="Save as"
      mapsMenu={{
        entries: async () => [
          { type: "item", value: "open-dialog", label: "Open…" },
          { type: "separator", id: "recent" },
          { type: "group", label: "Recent", items: [{ value: "open:/maps/Trip.mindmap", label: "Trip" }] },
        ],
        onAction: (value) => chosen.push(value),
      }}
    />,
  )
  expect(screen.getByRole("button", { name: "Save as" })).toBeInTheDocument()
  await user.click(screen.getByRole("button", { name: "Trip, maps" }))
  await wait()
  await user.click(await screen.findByRole("menuitem", { name: "Trip" }))
  expect(chosen).toEqual(["open:/maps/Trip.mindmap"])
})
