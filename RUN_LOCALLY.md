# Running BlocksIDE locally

How to install, run, and test the app on your machine.

## Prerequisites

- **Node.js** — verified on **v26.2.0** (Vite 8 requires ≥20.19; see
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

Serves the IDE at **http://localhost:3000/BlocksIDE/build/** with live reload (HMR).
The `/BlocksIDE/build/` prefix is the production `base` (the GitHub-Pages folder),
so dev and prod resolve assets identically.

### What to test manually

- Open the sample programs in `examples/` in the editor.
- Drag blocks out of the toolbox, zoom, and generate code.
- Use the **RUN** button to execute the current program.
- QA in **both Chrome and Firefox** — the June 2026 Chrome flyout-drag issue (#24) was
  source-fixed in `src/blockly.js` in December 2026 and passed QA in both browsers.

## Build and test

```powershell
pnpm run build   # production bundle into build/ (committed; GitHub Pages serves it)
pnpm test        # smoke test suite (Vitest, single run)
```

To try the production bundle locally: `pnpm dlx serve build`.

> ⚠️ `pnpm run build` overwrites the committed `build/` folder with a freshly hashed
> bundle (the lockfile resolves newer in-range versions than the original ad-hoc tree),
> so expect `build/` to show up in `git status` after every build.

## Expected warnings (all harmless)

- `Some chunks are larger than 500 kB after minification` — the 2017 Blockly bundle
  is ~1.4 MB; splitting it belongs to Phase 2 (modern Blockly). Cosmetic.
- `Use of direct eval` — the app's own RUN button (`eval(blockly_code)` in
  `Layout1b2.jsx`) and Blockly's Closure module loader; both pre-date the migration.

## Node compatibility note

The old CRA toolchain (`webpack-dev-server` 2.4.5) crashed on Node ≥ 12 with
`Error: No such module: http_parser` (via `spdy`) and needed a committed pnpm
patch (`patches/webpack-dev-server@2.4.5.patch`). Phase 1 replaced CRA with Vite,
so that patch and its `patchedDependencies` entry are gone — `pnpm start` runs on
modern Node with no patches.