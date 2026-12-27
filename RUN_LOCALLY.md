# Running BlocksIDE locally

How to install, run, and test the app on your machine.

## Prerequisites

- **Node.js** — verified on **v26.2.0** (Vite 8 requires ≥20.19)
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

Serves the IDE at **http://localhost:3000/BlocksIDE/** with live reload (HMR).
The `/BlocksIDE/` prefix is the production `base` (the GitHub-Pages site root),
so dev and prod resolve assets identically.

### What to test manually

- Open the sample programs in `examples/` in the editor.
- Drag blocks out of the toolbox, zoom, and generate code.
- Use the **RUN** button to execute the current program.
- QA in **both Chrome and Firefox** — the June 2026 Chrome flyout-drag issue (#24) was
  source-fixed in `src/blockly.js` in December 2026 and passed QA in both browsers.

## Build and test

```powershell
pnpm run build   # production bundle into build/ (gitignored; CI publishes it)
pnpm test        # smoke test suite (Vitest, single run)
```

To try the production bundle locally: `pnpm dlx serve build`.

> Note: `build/` is gitignored — the GitHub Actions workflow
> (`.github/workflows/pages.yml`) builds it from source on every push to
> `master` and publishes it to GitHub Pages, so a local build never shows
> up in `git status`.

## Expected warnings (all harmless)

None at present. The two known-noise items are already silenced in
`vite.config.mjs`: the ~1.8 MB bundle (dominated by Blockly) is under the
raised `chunkSizeWarningLimit: 2000`, and the `IMPORT_IS_UNDEFINED`
static-analysis false positive is suppressed via `onwarn`. Both are
cosmetic, not defects.

## Node compatibility note

The old CRA toolchain (`webpack-dev-server` 2.4.5) crashed on Node ≥ 12 with
`Error: No such module: http_parser` (via `spdy`) and needed a committed pnpm
patch (`patches/webpack-dev-server@2.4.5.patch`). Phase 1 replaced CRA with Vite,
so that patch and its `patchedDependencies` entry are gone — `pnpm start` runs on
modern Node with no patches.
