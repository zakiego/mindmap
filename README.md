# Mindmap

An open-source mindmap you drive with the keyboard or the mouse. Type a thought, press Tab for a child, Enter for a sibling, drag a node onto another to move it.

Live at [mindmap.zakiego.com](https://mindmap.zakiego.com). The editor is at [/app](https://mindmap.zakiego.com/app).

## Layout

```
apps/
  web/        Vite app: landing at /, editor at /app, deploys to Cloudflare Workers
  desktop/    MyGo desktop app that mounts the same editor (coming)
packages/
  editor/     React + ui-sdk mindmap editor
```

## Develop

Needs Node 24 and pnpm (the version is pinned in `package.json`).

```bash
pnpm install
pnpm dev         # web app
pnpm typecheck
pnpm test
pnpm build
```

## Deploy

Every push to `main` builds and deploys `apps/web` through Cloudflare Workers Builds. There's no GitHub Actions workflow for the site.

## License

[MIT](LICENSE)
