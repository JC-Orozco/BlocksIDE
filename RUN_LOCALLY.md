# Running BlocksIDE locally

How to install, run, and test the app on your machine.

## Prerequisites

- **Node.js** — verified on **v26.2.0** (the 2017-era toolchain still works; see
  [MIGRATION.md](MIGRATION.md) for the modernization plan)
- **pnpm 11** — the package manager of record (`pnpm-lock.yaml` is committed)

## Install

```powershell
pnpm install --frozen-lockfile
```

pnpm ≥ 10 blocks dependency postinstall scripts by default; `allowBuilds` in
`pnpm-workspace.yaml` already approves the two this project needs (`core-js`, `es5-ext`).

## Run the dev server

```powershell
pnpm start
```

Serves the IDE at **http://localhost:3000** with live reload.

### What to test manually

- Open the sample programs in `examples/` in the editor.
- Drag blocks out of the toolbox, zoom, and generate code.
- Use the **RUN** button to execute the current program.
- QA in **both Chrome and Firefox** — the June 2026 Chrome flyout-drag issue (#24) was
  source-fixed in `src/blockly.js` in December 2026 and passed QA in both browsers.

## Build and test

```powershell
pnpm run build   # production bundle into build/ (committed; GitHub Pages serves it)
pnpm test        # smoke test suite (runs in watch mode)
```

To try the production bundle locally: `pnpm dlx serve build`.

> ⚠️ `pnpm run build` overwrites the committed `build/` folder with a freshly hashed
> bundle (the lockfile resolves newer in-range versions than the original ad-hoc tree),
> so expect `build/` to show up in `git status` after every build.

## Expected warnings (all harmless)

- `Accessing non-existent property 'cat'/'cd'/...` — newer Node flags circular `require`s
  inside the old `shelljs`; cosmetic only.
- `util._extend API is deprecated` — same story, from 2017-era dependencies.
- `Skipping static resource ... max size is 2.1 MB` — **sw-precache** (the service-worker
  generator) skips files >2 MB in the *precache manifest*. The bundle is still emitted by
  webpack and the app is unaffected; the committed `service-worker.js` never precached the
  main JS either.

## Node compatibility note

`pnpm start` originally crashed on Node ≥ 12 with `Error: No such module: http_parser`:
webpack-dev-server 2.4.5 eagerly requires `spdy` (→ `http-deceiver` →
`process.binding('http_parser')`, removed in Node 12), even though spdy is only used for
HTTPS. This is fixed by a committed pnpm patch that makes the require lazy:
`patches/webpack-dev-server@2.4.5.patch`, registered via `patchedDependencies` in
`pnpm-workspace.yaml`. It ships with `pnpm install --frozen-lockfile` — don't delete the
patch without re-running `pnpm start`.