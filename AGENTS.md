# AGENTS.md

Mindmap: an open-source mindmap you drive with the keyboard or the mouse. Tab adds a branch, Enter adds the next idea, the arrows move between ideas and Space folds a branch. It runs in the browser at `/app` and as a desktop app on macOS, Windows and Linux. `README.md` and `PLAN.md` are the source of truth for scope and behavior. Read the section you're working on before writing code.

## Layout

```
packages/editor   the editor (React, ui-sdk, zustand), shared by web and desktop
apps/web          the web app: the editor at /app, plus the old landing at / (Vite, Cloudflare Workers)
apps/desktop      the desktop app (MyGo: Go plus the same editor)
apps/site         the website and docs (Next.js, Fumadocs)
scripts/          the style check and the release script
docs/style/       the shared writing, code, ui and git rules
```

## Rules

- Every action works by keyboard and by mouse, on web and desktop, and undo reverts each one. Nothing is keyboard-only or mouse-only (`PLAN.md`, "Interactions" and "Done when").
- Maps never leave the device. The web app keeps them in IndexedDB, the desktop app in `.mindmap` files. No account, no server storage, no analytics in the editor (`SECURITY.md`).
- A `.mindmap` file is versioned JSON (`packages/editor/src/model/file.ts`). A change to its shape bumps `FILE_VERSION` and still opens older files.
- The desktop app's version also lives in `apps/desktop/mygo.config.ts` and `apps/desktop/package.json`. Only the release PR moves them (`mindmap-release`).
- A change to the keys, the file format or the desktop app updates `apps/site/content/docs` in the same PR (`CONTRIBUTING.md`).
- `apps/web` still serves the old landing page at `/` on mindmap.zakiego.com. Leave it until the domain moves to `apps/site`.

## Commands

```bash
pnpm install                              # every app
pnpm dev                                  # web app at http://localhost:5173/app/
pnpm dev:site                             # site at http://localhost:4896
pnpm typecheck                            # every package
pnpm test                                 # every package, including go vet and go test for the desktop app
pnpm build                                # the web app
pnpm build:site                           # the site, to apps/site/out
bash scripts/check-style.sh               # writing rules (pnpm check:style)
bash scripts/check-style.test.sh          # the style check's self-test
node scripts/release.ts check             # changelog and version agree
node scripts/release.ts suggest           # the next bump, read from Unreleased
```

The desktop app has its own commands in `apps/desktop` (`pnpm run dev`, `pnpm run build`). See `README.md`.

CI (`.github/workflows/ci.yml`) runs the web, site and style checks on every push and PR. `release.yml` builds and publishes the desktop app when a `v*` tag is pushed.

In T3, `t3.json` declares Setup Worktree, Clean Worktree, Web dev, Site dev, Test and Typecheck. Import the actions in Settings > Projects > Actions.

## Versions and changelog

- SemVer. The version lives only in the root `package.json` `"version"`. It is `0.0.0` until the first release, which is `0.1.0`.
- The changelog is `apps/site/content/docs/changelog.mdx` (https://mindmap.zakiego.com/docs/changelog). Every user-visible PR adds one short line under `## Unreleased` in the same PR, ending with its PR link once the PR is open. `node scripts/release.ts check` fails when the changelog and the version disagree.
- A release is a PR from `release/vX.Y.Z`, opened with `node scripts/release.ts open <bump>`. Merging it is the maintainer's yes, and `node scripts/release.ts tag-merged` tags it after. Other PRs never bump the version. Never bump it by hand.
- `docs/style/git.md` has the full rules.

In this repo, MyGo also needs the version in `apps/desktop/mygo.config.ts` and `apps/desktop/package.json`, and the updater shows `apps/desktop/CHANGELOG.md` as release notes. The release PR syncs all three (`mindmap-release`). Mindmap released 0.1.0 and 0.2.0 before this changelog existed.

## Style

- `docs/style/writing.md`: every piece of text. `bash scripts/check-style.sh` checks it.
- `docs/style/code.md`: every code change.
- `docs/style/ui.md`: the public site's shared look.
- `docs/style/git.md`: branches, commits, pull requests, changelog entries and releases.
- `PRODUCT.md`, `DESIGN.md`, `docs/site-contract.md`: what is specific to this product.

In this repo:

- The editor follows its own light and dark tokens (`packages/editor/src/tokens.css`). The site is dark only, and its hero puts the editor on its dark tokens.
- The desktop app's skills in `apps/desktop/.agents/skills` come from MyGo. Don't edit them here.

## Skills

Repo workflows live in `.agents/skills/` (`.claude/skills` links there). Use them instead of improvising:

- `mindmap-changelog`: add an Unreleased entry for a user-visible change.
- `mindmap-release`: tag the merged release, open the next release PR.
- `mindmap-pr`: checks and conventions before opening a PR against `main`.
