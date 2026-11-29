# Mindmap design

Where the design rules live:

- `docs/style/ui.md`: the look this site shares with the maintainer's other projects (tokens, type, header, footer, buttons, the landing page's section order).
- `docs/site-contract.md`: what is specific to this product's landing page and docs.
- `docs/ui-contract.md`: the editor.
- `PRODUCT.md`: who it's for and the facts the UI must not contradict.

This file records design calls about Mindmap as they're made. A rule that would hold for any project doesn't belong here.

## Decisions

- 2026-11-28, editor node and edge look. Variants: Cards (every node a ringed card, neutral edges), Outline (no containers, text sits on the branch line), Branches (one muted hue per top-level branch, edges taper with depth). Kept Branches as the default, in the light theme. Cards and Outline stay as looks a user can pick per map. Reason: "Default branches light, but of course we do have several templates later user can pick".
- 2026-11-28, landing hero. Variants: Stage (headline over a large framed app window with the top bar), Try it (split layout with a live card you can type in), Keys (centered headline, the map builds over a dot grid while keycaps light up with a one-line caption). Kept Keys.
- 2026-11-30, public site. The landing page was rebuilt in `apps/site` (Next.js and Fumadocs, dark only, per `docs/style/ui.md`) with the Keys hero kept as its visual. The old landing in `apps/web` stays live until the domain moves.
