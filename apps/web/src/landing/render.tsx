import { StrictMode } from "react"
import { renderToString } from "react-dom/server"
import { Landing } from "./landing"

function render() {
  return renderToString(
    <StrictMode>
      <Landing />
    </StrictMode>,
  )
}

export { render }
