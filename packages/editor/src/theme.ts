type Theme = "light" | "dark"

const KEY = "theme"

function currentTheme(): Theme {
  if (typeof document === "undefined") return "light"
  const set = document.documentElement.dataset.theme
  if (set === "dark" || set === "light") return set
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute(
    "content",
    theme === "dark" ? "#030303" : "#fbfbfb",
  )
  try {
    localStorage.setItem(KEY, theme)
  } catch {}
}

export { currentTheme, setTheme }
export type { Theme }
