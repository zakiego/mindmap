# Mindmap site: design contract

The contract for `apps/site`: the landing page and the docs. Written before building, and the finish gate checks against it. The shared look is in `docs/style/ui.md`. This file only holds what is specific to Mindmap.

## Audience and task

People who think in outlines and want to move fast, most of them on a keyboard.

Primary task: see in one screen that the whole map is built from a handful of keys, then open the app or read how.

## Category default and its opposite

- Default: XMind-style maps with rainbow branches, clip-art icons and heavy shadows, under a "Think better" hero with a feature grid.
- Predictable opposite: a static screenshot of a gray node graph.
- Neither. The hero is the real editor building a map on a loop while the keycaps light up, so the claim proves itself.

## Landing page shape

The section order is the one in `docs/style/ui.md`. For Mindmap:

- Hero: the headline "A mindmap you build with your keyboard", the sentence "Free and open source, on the web and your desktop", a primary pill to `/docs` and a secondary pill to the app, then the keyboard demo in a framed stage.
- Middle: "One key per move" (Tab, Enter, the arrows and Space, each card to `/docs/keys`), "Your maps stay yours" (cards to `/docs/files`), "On your desktop too" (platform pills to the latest release and a link to `/docs/desktop`).
- Closing: "Start your first map", with pills to `/docs` and the app.
- The header adds one item after `Docs` and `GitHub ↗`: "Open the app ↗".

## Content rules

- Facts only: the keys the editor really has and the files it really writes. No invented users, numbers or prices, no sign-up.
- The demo map is made up (a trip to Japan). No real names or personal content.

## Look

Follows `docs/style/ui.md`, dark only. Specific to Mindmap:

- The mark is a root idea with two branches, the same as the app's icon.
- Keycaps are the one ornament: dark plates on the stage, the pressed key ringed in text color.
- The editor in the hero uses its own dark tokens (`data-theme="dark"` on `<html>`), with a transparent canvas so the stage shows through.

## Docs

- Dark only, like the landing, with the landing's palette (`apps/site/app/globals.css`).
- Pages: Quick start, Keys, Files, Desktop app, Changelog.

## States and sizes

Static page, so no loading or error states. Works at 390, 768, 1024 and 1440 wide. On a phone the copy comes first, and the demo with its keys and caption fits in one screen. With reduced motion the demo shows its finished map.
