# Contributing

Thanks for looking. Mindmap is a personal project with one maintainer, so small, focused pull requests get reviewed fastest. For anything bigger than a bug fix, open an issue first so we can agree on the approach.

## Setup

- `packages/editor`: the editor, shared by the web and desktop apps.
- `apps/web`: the web app at `/app`, plus the current landing page (Vite, Cloudflare Workers).
- `apps/desktop`: the desktop app (MyGo, Go plus the same editor).
- `apps/site`: the website and docs (Next.js, Fumadocs).

You need Node 24 and pnpm (the version in `package.json`). The desktop app also needs Go (the version in `apps/desktop/go.mod`).

```bash
pnpm install
pnpm dev          # the web app at http://localhost:5173
pnpm dev:site     # the site at http://localhost:4896
```

## Before you open a PR

```bash
pnpm typecheck
pnpm test
pnpm build
pnpm build:site
```

CI runs the same checks.

## Conventions

- Commits, branches, pull requests and changelog entries follow [docs/style/git.md](docs/style/git.md). In short: [Conventional Commits](https://www.conventionalcommits.org), one logical change per commit, and a change someone using Mindmap would notice adds one line under `## Unreleased` in `apps/site/content/docs/changelog.mdx`.
- Text follows [docs/style/writing.md](docs/style/writing.md), code follows [docs/style/code.md](docs/style/code.md), and anything visible follows [docs/style/ui.md](docs/style/ui.md). `bash scripts/check-style.sh` checks the writing rules.
- Add or update tests for behavior changes.
- If a change touches the keys, the file format or the desktop app, update the docs in `apps/site/content/docs` in the same PR.
- Don't put real names, phone numbers, emails or tokens in tests, fixtures or docs. Use placeholders that are plainly made up.

`AGENTS.md` has the full set of conventions.

## Security

Found a vulnerability? Don't open an issue or a pull request. Follow [SECURITY.md](SECURITY.md).

## Code of conduct

Taking part means following the [code of conduct](CODE_OF_CONDUCT.md).

## License

By contributing, you agree your work is released under the [MIT License](LICENSE).
