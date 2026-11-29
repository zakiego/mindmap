# Mindmap editor: design contract

The contract for the editor in `packages/editor`, which the web and desktop apps both show. The finish gate checks against it. The public site has its own contract in `docs/site-contract.md`.

- Audience: people who think in outlines and want to move fast, most of them on a keyboard.
- Primary task: get a thought down and restructure it without leaving the keys.
- Category default: XMind-style maps with rainbow branches, clip-art icons and heavy shadows.
- Its predictable opposite: a bare node graph of gray boxes with ports on a dot grid.
- What this product does that neither shows: the node is the cursor. Structure carries the hierarchy, so selection and editing always read at a glance, and color only marks which branch you're in.
- Required states: empty map (one root, editing), selected, editing, collapsed with a hidden count, drop target, a 300-character node, emoji and Arabic text, 15 levels deep, 500 nodes, light and dark.
