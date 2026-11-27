# Design

## Contract

- Audience: people who think in outlines and want to move fast, most of them on a keyboard.
- Primary task: get a thought down and restructure it without leaving the keys.
- Category default: XMind-style maps with rainbow branches, clip-art icons and heavy shadows.
- Its predictable opposite: a bare node graph of gray boxes with ports on a dot grid.
- What this product does that neither shows: the node is the cursor. Structure carries the hierarchy, so selection and editing always read at a glance, and color only marks which branch you're in.
- Required states: empty map (one root, editing), selected, editing, collapsed with a hidden count, drop target, a 300-character node, emoji and Arabic text, 15 levels deep, 500 nodes, light and dark.

## Decisions

- 2026-11-28, editor node and edge look. Variants: Cards (every node a ringed card, neutral edges), Outline (no containers, text sits on the branch line), Branches (one muted hue per top-level branch, edges taper with depth). Kept Branches as the default, in the light theme. Cards and Outline stay as looks a user can pick per map. Reason: "Default branches light, but of course we do have several templates later user can pick".
- 2026-11-28, landing hero. Variants: Stage (headline over a large framed app window with the top bar), Try it (split layout with a live card you can type in), Keys (centered headline, the map builds over a dot grid while keycaps light up with a one-line caption). Kept Keys.
