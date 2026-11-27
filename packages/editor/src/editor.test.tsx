import { render, screen } from "@testing-library/react"
import { Editor } from "./editor"

test("renders the editor landmark", () => {
  render(<Editor />)
  expect(screen.getByRole("main", { name: "Mindmap editor" })).toBeInTheDocument()
})
