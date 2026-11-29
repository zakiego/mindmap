---
name: mindmap-pr
description: Open a pull request in zakiego/mindmap the repo's way. Branches from origin/main, runs the checks for the packages touched, makes sure the changelog has the change, and opens a draft PR against main with a TL;DR-first body. Use when asked to "open a PR", "create a PR", "ship this", or "/pd" in the mindmap repo. Overrides the generic github-create-pr skill here.
---

# Mindmap PR

## Before pushing

1. The branch is based on `origin/main`, and the PR targets `main`.
2. Commits are Conventional Commits, one logical change each, tests passing at every commit (`docs/style/git.md`). Scopes in use: `editor`, `web`, `desktop`, `site`. Breaking changes get `!`.
3. Run the checks for every package the diff touches (find them with `git diff --name-only origin/main...`):
   ```bash
   pnpm --filter @mindmap/editor --filter @mindmap/web typecheck
   pnpm --filter @mindmap/editor --filter @mindmap/web test
   pnpm --filter @mindmap/web build
   (cd apps/desktop && pnpm test)       # go vet and go test, when apps/desktop changed
   pnpm --filter @mindmap/site typecheck
   pnpm --filter @mindmap/site test
   pnpm --filter @mindmap/site build
   bash scripts/check-style.sh
   ```
4. Changelog: if the change is user-visible, `## Unreleased` in `apps/site/content/docs/changelog.mdx` has its line (`mindmap-changelog`), one short sentence. `node scripts/release.ts check` passes. Don't bump the version in the PR: that happens in the release PR (`mindmap-release`).
5. Keys, the file format or the desktop app changed? The docs in `apps/site/content/docs` are updated.
- Visible change? You have before and after screenshots.
- No em dashes in code, comments, docs or the PR. English everywhere.

## Open it

- Draft, assigned to `zakiego`, labels picked from `gh label list`.
- Body through `--body-file`, never inline. No session links.
- Title is the main commit's subject, Conventional Commits style.

```bash
gh pr create --draft --base main --assignee zakiego --label <label> --title "<type(scope): subject>" --body-file /tmp/mindmap-pr.md
```

Body shape (one line per paragraph, GitHub reflows them):

```md
TL;DR: <one or two sentences on what changes for someone using Mindmap>

## What changed
- <one line per logical change>

## How I checked
- <commands run and their result>
- <screenshots for visible changes>

## Changelog
<the Unreleased lines this PR adds, or "None: internal only">
```

Right after `gh pr create`, end the changelog line with the new PR's link (`([#N](https://github.com/zakiego/mindmap/pull/N))`), commit it as `docs(changelog): link the PR` and push.

When the user asked for the PR, push and create it without showing a draft first, then send the link. Otherwise show the title and body and wait.
