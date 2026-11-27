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
import type { Look, MapSummary } from "./model/types"
import { currentTheme, setTheme, type Theme } from "./theme"

const LOOK_LABELS: Record<Look, string> = { branches: "Branches", cards: "Cards", outline: "Outline" }

type MapsMenuAction = "new" | "rename" | "import" | "delete" | `open:${string}`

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
  maps,
  onLoadMaps,
  onMapsAction,
  onExport,
}: {
  store: EditorStore
  look: Look
  canvas: () => CanvasApi | null
  maps: MapSummary[]
  onLoadMaps: () => void
  onMapsAction: (action: MapsMenuAction) => void
  onExport: () => void
}) {
  const title = useStore(store, (state) => mapTitle(state.map))
  const mapId = useStore(store, (state) => state.map.id)
  const canUndo = useStore(store, (state) => state.past.length > 0)
  const canRedo = useStore(store, (state) => state.future.length > 0)
  const [theme, setThemeState] = useState<Theme>(currentTheme)
  const nextTheme = theme === "dark" ? "light" : "dark"

  return (
    <header data-slot="mindmap-top-bar">
      <Menu
        presentation="auto"
        onOpenChange={(open) => {
          if (open) onLoadMaps()
        }}
        onAction={(value) => onMapsAction(value as MapsMenuAction)}
      >
        <MenuTrigger aria-label={`${title}, maps`}>
          <span data-slot="mindmap-title-text">{title}</span>
          <CaretDown aria-hidden="true" weight="bold" />
        </MenuTrigger>
        <MenuContent align="start">
          <MenuItem value="new">New map</MenuItem>
          <MenuItem value="rename">Rename…</MenuItem>
          <MenuItem value="import">Import…</MenuItem>
          {maps.length > 1 && (
            <>
              <MenuSeparator />
              <MenuGroup>
                <MenuGroupLabel>Recent</MenuGroupLabel>
                {maps
                  .filter((map) => map.id !== mapId)
                  .slice(0, 8)
                  .map((map) => (
                    <MenuItem key={map.id} value={`open:${map.id}`}>
                      {map.title}
                    </MenuItem>
                  ))}
              </MenuGroup>
            </>
          )}
          <MenuSeparator />
          <MenuItem value="delete" data-danger="">
            Delete map…
          </MenuItem>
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
        <IconButton label="Export" onPress={onExport}>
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
export type { MapsMenuAction }
