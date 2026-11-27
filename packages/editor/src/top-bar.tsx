"use client"

import {
  ArrowClockwise,
  ArrowCounterClockwise,
  CaretDown,
  CornersOut,
  DownloadSimple,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  Moon,
  Palette,
  Sun,
} from "@phosphor-icons/react/ssr"
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuItemIndicator,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu"
import { Toolbar, ToolbarButton, ToolbarSeparator } from "@ui-sdk/react/toolbar"
import { Tooltip, TooltipContent, TooltipShortcut, TooltipTrigger } from "@ui-sdk/react/tooltip"
import { type ReactNode, useState } from "react"
import { useStore } from "zustand"
import type { CanvasApi } from "./canvas/canvas-react"
import { mapTitle } from "./model/map"
import type { EditorStore } from "./model/store"
import type { Look } from "./model/types"
import { currentTheme, setTheme, type Theme } from "./theme"

const LOOK_LABELS: Record<Look, string> = { branches: "Branches", cards: "Cards", outline: "Outline" }

type MapsMenuEntry =
  | { type: "item"; value: string; label: string; danger?: boolean }
  | { type: "separator"; id: string }
  | { type: "group"; label: string; items: { value: string; label: string }[] }

function IconButton({
  label,
  shortcut,
  onPress,
  disabled,
  zoom,
  children,
}: {
  label: string
  shortcut?: string
  onPress: () => void
  disabled?: boolean
  zoom?: boolean
  children: ReactNode
}) {
  return (
    <Tooltip>
      <ToolbarButton
        render={<TooltipTrigger />}
        aria-label={label}
        disabled={disabled}
        data-zoom={zoom ? "" : undefined}
        onClick={onPress}
      >
        {children}
      </ToolbarButton>
      <TooltipContent>
        {label}
        {shortcut && <TooltipShortcut shortcut={shortcut} />}
      </TooltipContent>
    </Tooltip>
  )
}

function TopBar({
  store,
  look,
  canvas,
  entries,
  onLoadEntries,
  onMapsAction,
  exportLabel,
  onExport,
}: {
  store: EditorStore
  look: Look
  canvas: () => CanvasApi | null
  entries: MapsMenuEntry[]
  onLoadEntries: () => void
  onMapsAction: (value: string) => void
  exportLabel: string
  onExport: () => void
}) {
  const title = useStore(store, (state) => mapTitle(state.map))
  const canUndo = useStore(store, (state) => state.past.length > 0)
  const canRedo = useStore(store, (state) => state.future.length > 0)
  const [theme, setThemeState] = useState<Theme>(currentTheme)
  const nextTheme = theme === "dark" ? "light" : "dark"

  return (
    <header data-slot="mindmap-top-bar">
      <Menu
        presentation="auto"
        onOpenChange={(open) => {
          if (open) onLoadEntries()
        }}
        onAction={(value) => onMapsAction(String(value))}
      >
        <MenuTrigger aria-label={`${title}, maps`}>
          <span data-slot="mindmap-title-text">{title}</span>
          <CaretDown aria-hidden="true" weight="bold" />
        </MenuTrigger>
        <MenuContent align="start">
          {entries.map((entry) =>
            entry.type === "separator" ? (
              <MenuSeparator key={entry.id} />
            ) : entry.type === "group" ? (
              <MenuGroup key={`group-${entry.label}`}>
                <MenuGroupLabel>{entry.label}</MenuGroupLabel>
                {entry.items.map((item) => (
                  <MenuItem key={item.value} value={item.value}>
                    {item.label}
                  </MenuItem>
                ))}
              </MenuGroup>
            ) : (
              <MenuItem key={entry.value} value={entry.value} data-danger={entry.danger ? "" : undefined}>
                {entry.label}
              </MenuItem>
            ),
          )}
        </MenuContent>
      </Menu>

      <Toolbar aria-label="Map tools">
        <IconButton label="Undo" shortcut="mod+z" disabled={!canUndo} onPress={() => store.getState().undo()}>
          <ArrowCounterClockwise aria-hidden="true" />
        </IconButton>
        <IconButton label="Redo" shortcut="mod+shift+z" disabled={!canRedo} onPress={() => store.getState().redo()}>
          <ArrowClockwise aria-hidden="true" />
        </IconButton>
        <ToolbarSeparator data-zoom="" />
        <IconButton label="Zoom out" zoom onPress={() => canvas()?.zoomOut()}>
          <MagnifyingGlassMinus aria-hidden="true" />
        </IconButton>
        <IconButton label="Zoom in" zoom onPress={() => canvas()?.zoomIn()}>
          <MagnifyingGlassPlus aria-hidden="true" />
        </IconButton>
        <IconButton label="Fit map" onPress={() => canvas()?.fit()}>
          <CornersOut aria-hidden="true" />
        </IconButton>
        <ToolbarSeparator />
        <Menu presentation="auto">
          <Tooltip>
            <ToolbarButton render={<MenuTrigger render={<TooltipTrigger />} />} aria-label="Look">
              <Palette aria-hidden="true" />
            </ToolbarButton>
            <TooltipContent>Look</TooltipContent>
          </Tooltip>
          <MenuContent align="end">
            <MenuRadioGroup value={look} onValueChange={(value) => store.getState().setLook(value as Look)}>
              {(Object.keys(LOOK_LABELS) as Look[]).map((option) => (
                <MenuRadioItem key={option} value={option}>
                  <MenuItemIndicator />
                  {LOOK_LABELS[option]}
                </MenuRadioItem>
              ))}
            </MenuRadioGroup>
          </MenuContent>
        </Menu>
        <IconButton label={exportLabel} onPress={onExport}>
          <DownloadSimple aria-hidden="true" />
        </IconButton>
        <IconButton
          label={nextTheme === "dark" ? "Switch to dark theme" : "Switch to light theme"}
          onPress={() => {
            setTheme(nextTheme)
            setThemeState(nextTheme)
          }}
        >
          {theme === "dark" ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
        </IconButton>
      </Toolbar>
    </header>
  )
}

export { TopBar }
export type { MapsMenuEntry }
