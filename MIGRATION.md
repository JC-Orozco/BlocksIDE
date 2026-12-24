# BlocksIDE Modernization — Migration Assessment

> Assessment doc, 2026-12-16. Current stack verified healthy on Node v26.2.0:
> `npm run build` ✅ compiles · `npm test` ✅ green (1/1) · `pnpm start` ✅ serves at :3000
> *(only after the 2026-12-19 dev-server patch — Phase 0 item 4; unpatched it crashes on
> Node ≥ 12)*.
> This document describes *how* to modernize; it does not change runtime code.
>
> **Decisions already made:** Phase-1 target is **React 18**; the editor goes to
> **`react-codemirror2` (CodeMirror 5)** first, with a **CodeMirror 6** (`@uiw/react-codemirror`)
> port deferred to Phase 3; the toolchain moves **CRA → Vite** (Create React App was
> [officially deprecated by the React team on 2025-02-14](https://react.dev/blog/2025/02/14/sunsetting-create-react-app));
> the package manager is **pnpm** (`pnpm-lock.yaml`, `pnpm install --frozen-lockfile` in CI;
> `allowBuilds` for `core-js`/`es5-ext` in `pnpm-workspace.yaml`).

---

## 1. Executive summary

BlocksIDE (v0.3.23) is a 2016/2017-era Create React App 1.x / React 15 / webpack 2 app whose
core library — **Blockly via the dead `node-blockly` wrapper — is roughly nine years old**.
The React/bundler side is a routine, low-risk upgrade; the **Blockly port is the real project**
(~3,200 lines of custom blocks, generators, and an AST→XML converter written against
2017-era Blockly internals). Doing everything at once is how migrations die; the plan below
splits it into four phases, each independently shippable, each ending green.

| Phase | Scope | Est. effort | Risk |
|---|---|---|---|
| 0 | Safety net: lockfile, tag, fixtures-as-tests scaffolding | 0.5 day | — |
| 1 | Vite + React 18 + Vitest + `react-codemirror2` (Blockly stays old, vendored) | 1–2 days | 🟡 Low–Med |
| 2 | **Blockly port: `node-blockly` → `blockly` v13** | 3–8 days | 🔴 High |
| 3 | Library modernization (acorn 8, CodeMirror 6, file-saver, react-tabs, PWA) | 1–2 days | 🟢 Low |
| 4 | Hygiene: CI, GH-Pages deploy action, untrack `build/`, `npm audit` | 0.5–1 day | 🟢 Low |

Nice side effect: the `snapsvg` + webpack `imports-loader` hack disappears in Phase 2
(modern Blockly no longer uses Snap.svg). And the README's *"only works on Firefox/Safari"*
note has already been root-caused and source-fixed on `fix_chrome_flyout_drag` — see §3.2.

---

## 2. Current state

### 2.1 Toolchain & repo health

- `react-scripts` **1.0.6** (June 2017): webpack 2, Jest 20, Babel 6-era pipeline. The last
  CRA release ever is `react-scripts` 5.0.1 (maintenance only). It still happens to build
  today on Node 26, but every layer under it is unmaintained and `npm audit` will not converge.
- **No `package-lock.json`** and `node_modules` (1,040 packages) was populated ad hoc —
  the current tree is not reproducible.
- **Phantom dependency:** `Editor1.jsx`/`Editor2.jsx` import `codemirror/...`, but
  `codemirror` is *not declared in `package.json`* (it's only there transitively via
  `react-codemirror`). A fresh `npm install` today (npm ≥7 enforces peer deps strictly)
  would very likely break the build.
- **Git dependency:** `"node-blockly": "https://github.com/JC-Orozco/node-blockly.git"`
  (a fork of `mo4islona/node-blockly` v1.0.18, last published ~2017). Its
  `lib/blockly_compressed_browser.js` is a Closure-compiled ~2016/2017 Blockly bundle
  (649 KB, verified present in `node_modules`).
- **`build/` is committed to git** (GitHub Pages served from the repo folder); the only
  gitignored things are `node_modules`/`bower_components`.

### 2.2 Dependency inventory (current → target)

Verified against the npm registry on 2026-12-16:

| Package | Installed | Latest today | Action |
|---|---|---|---|
| `react` / `react-dom` | 15.5.4 | 19.3.1 | → **`^18.3.1`** in Phase 1 (decision), optionally 19 in Phase 4 |
| `react-scripts` | 1.0.6 | 5.0.1 (dead-end) | **remove** in Phase 1 → `vite` 8.4.4 + `@vitejs/plugin-react` 6.3.1 |
| Jest (bundled) | 20.0.3 | — | **remove** in Phase 1 → `vitest` 5.1.2 + `jsdom` |
| `node-blockly` (git) | 1.0.18 (2017) | abandoned | **replace** in Phase 2 with `blockly` **13.5.1** (v13 line; Raspberry Pi Foundation-maintained) |
| `snapsvg` + `imports-loader` | 0.5.1 / 0.7.1 | 0.5.1 / 5.0.0 | keep with shim in Phase 1; **delete both** in Phase 2 |
| `acorn` | 5.0.3 | 8.19.2 | → acorn 8 in Phase 3; **delete** `acorn-dynamic-import` + `acorn-jsx-walk` (dead plugins; dynamic import is native ES2020 syntax, walker is already vendored in `js2blocks.js`) |
| `react-codemirror` | 1.0.0 | deprecated, peer `react ^15.5.4 <16` | → **`react-codemirror2` 9.0.1** + explicit `codemirror@^5.65` in Phase 1 |
| `@uiw/react-codemirror` (CodeMirror 6) | — | 4.25.14 | Phase 3 target for the editor |
| `file-saver` | 1.3.3 | 2.0.5 | Phase 3, trivial (`saveAs` API unchanged) |
| `react-tabs` | 1.0.0 | 6.1.3 | Phase 3; component API (`Tabs/TabList/Tab/TabPanel`) unchanged, minor class/CSS diffs |
| `react-split-pane` | 0.1.63 | 3.3.0 | **keep 0.1.x in Phases 1–3** (works on React 18; v3 is a rewritten API — evaluate later or consider `react-resizable-panels`) |
| Node.js runtime | v26.2.0 | — | fine: Vite 8 requires ≥20.19/≥22.12 |

### 2.3 React-compatibility audit (what actually blocks React 18)

Small, fully enumerated:

| # | Location | Old API | Fix (Phase 1) |
|---|---|---|---|
| 1 | `src/index.js:11` | `ReactDOM.render(<App/>, …)` | `createRoot(document.getElementById('root')).render(<App/>)` |
| 2 | `src/App.js:14` | `componentWillMount()` | rename to `UNSAFE_componentWillMount` (exact same timing; behavior-preserving) — or move body to constructor + a module-level init |
| 3 | `src/index.js:12` + `src/registerServiceWorker.js` | CRA legacy SW registration | remove in Phase 3 (or swap to `vite-plugin-pwa` if offline matters — open question) |
| 4 | `src/App.test.js:11` | `ReactDOM.render` in test | `createRoot` + `act` (Vitest port) |

**Clean bill otherwise:** no `React.PropTypes`, no string refs, no `findDOMNode`, no
legacy `context`, no `getInitialState`/`createReactClass` in app code. The class components in
`src/components/*.jsx` run unchanged on React 18. JSX lives in two `.js` files
(`index.js`, `App.js`) — rename them to `.jsx` for Vite/esbuild (or set an esbuild loader rule;
renaming is cleaner).

---

## 3. Blockly coupling (the hard part)

`node-blockly` wraps a **Closure-compiled ~2016/2017 Blockly**. Modern Blockly (v10 → v13,
2023–2026) removed or renamed everything below. Census of every `Blockly.*` symbol used by
`src/` (excluding `Blockly.Msg.*` keys — there are ~30 of those, all needing remapping):

| Used by BlocksIDE | Modern status (`blockly` v12/v13) | Port action |
|---|---|---|
| `Blockly.goog.dom.createDom(tag)` — `js2blocks.js:395` | **Removed** (Closure dependency dropped) | `Blockly.utils.xml.createElement(document, tag)` / `document.createElementNS(XML_NS, …)`. Note modern Blockly creates elements in the **XML namespace**; `js2blocks` currently builds plain elements — must feed `Xml.domToWorkspace` namespace-correct nodes. |
| `Blockly.Xml.domToWorkspace(workspace, xml)` — `js2blocks.js:1573` | Exists, **argument order swapped** to `domToWorkspace(xmlDom, workspace)` (verified old bundle signature: `domToWorkspace=function(a,b)` where `a` is the workspace) | Swap args at every call site. Classic silent-corruption trap. |
| `workspace.cleanUp_()` — `js2blocks.js:1574` | The `_` was Closure renaming; modern is `workspace.cleanUp()` (the code comment already says this) | Mechanical rename |
| `Blockly.JavaScript` (generator) — `generators/javascript/bi_blockly.js` (~60 registrations) | Global `Blockly.JavaScript` removed; modern: `import {javascriptGenerator} from 'blockly/javascript'` (also available as `Blockly.JavaScript` only in old shims) | Find/replace to `javascriptGenerator`; `ORDER_*`, `valueToCode`, `statementToCode`, `variableDB_.getName` are unchanged in spirit |
| `Blockly.Blocks.math.HUE` / `.logic.HUE` — `bi_blockly_overload.js:40`, `bi_blockly.js` | **Removed in v10** (colours moved to `Blockly.Themes`) | Keep local hue constants (the toolbox XML already hardcodes matching `colour="…"` values) or define a `Blockly.Themes.Classic` clone with `blockStyles` |
| `Blockly.Msg.*` (~30 keys: `MATH_ADDITION_SYMBOL`, `LOGIC_COMPARE_TOOLTIP_EQ`, …) | Reorganized in **v10+**: messages live in `blockly/msg/*` category modules with renamed/camelCase keys; some old keys removed | Re-map each key against current docs; for removed tooltip/symbol strings, inline literals (they're UI text, not logic) |
| `Blockly.svgResize(workspace)` — `Blockly1.jsx:452,457` | **Removed in v10** (workspaces resize via built-in observers) | Delete the calls and the manual resize plumbing they exist to serve |
| `Blockly.BlockSvg.prototype.addSelect` + `Blockly.addClass_` monkey-patch in `src/blockly.js` — the **issue #24 Chrome fix** (see §3.2) | Closure-mangled internal names; selection/rendering was reworked in v10–v13 and `addClass_` is no longer public | **Delete or rework**: re-run the Chrome flyout-drag test on v13 first — the re-append-on-hover root cause was old-renderer behavior and may not exist there |
| `Blockly.inject(div, opts)` — `Blockly1.jsx:421` | Exists; `opts.renderer` now matters (`'gerber'`/`'zen'`; the old default *classic* renderer was removed in v11+) | Pick a renderer, expect **visual diffs** (shape, bump style), retest `App.css` Blockly overrides |
| Toolbox as XML string — `Blockly1.jsx:35-417` | Still accepted; JSON toolbox is the modern path | Optional: convert to JSON; validate every `type` still exists in `blockly/blocks` (some std blocks were renamed/removed across v10–v13) |
| `Blockly.mainWorkspace` — `App.js:55`, `js2blocks.js:1555` | Exists (set by `inject`) | Keep, or pass the workspace handle explicitly (preferred) |
| `Blockly.Events.setGroup` / `Blockly.Variables.NAME_TYPE` / `Blockly.Generator.prototype.STATEMENT_PREFIX` | Still present in v12/v13 | Low risk; for `STATEMENT_PREFIX` (`bi_blockly.js:227-233`) set it on the `javascriptGenerator` **instance**, not the prototype |
| `Blockly.Blocks['x'] = {init…}` (~25 custom blocks in `bi_blockly.js`, 1,013 lines) | Still supported in v12/v13 but discouraged (class/JSON definitions preferred) | Phase 2 can keep as-is; optionally convert to JSON defs later. Field classes (`FieldDropdown/TextInput/Checkbox/Variable`) unchanged |
| `node-blockly/lib/javascript_compressed` — `blockly.js:14` | N/A | Replace with `import 'blockly/javascript'` |
| **Snap.svg global (`window.Snap`)** — `App.js:11`, `App.js:17` | Not needed by modern Blockly | **Delete** the `imports-loader` require and `window.Snap` |

### 3.1 Saved-program compatibility risk

Old Blockly workspace XML vs modern XML (`blocks`/`shadow` containers, `x`/`y` on blocks,
`field` element changes, `xmlns="https://developers.google.com/blockly/xml"`) differ.
js2blocks generates XML at runtime (fine after the port), but **any user-saved XML exports from
the old app may not load** on v13 without migration. Decide: accept breakage for saved XML,
or add a one-time normalizer. (The JS-editor→blocks path is unaffected; JS→AST→XML is ours.)

### 3.2 Finding: root cause of the "Chrome is broken" note (issue #24, Dec 2026)

The README's *"only works for now on Firefox and Safari"* is **drag-out-of-toolbox in Chrome**.
Root-caused via community **PR #25 by Han Ming (@hanming5)** — whose change, however, hand-edited
the *compiled* `build/index.html` (inline `<script>` patch) and `build/service-worker.js`.
**That approach was not accepted**; instead the PR's **source fix was adopted and the bundle was
recompiled from `src/`** (branch `fix_chrome_flyout_drag`, fast-forwarded into `master`):

- `1b368a0` — `src/blockly.js` fix, adopted verbatim from PR #25 (blob `88cc48a`), **authored by
  Han Ming** — the author field is the whole attribution (deliberately minimal: no extra prose).
- `3abd33e` — `build/` regenerated from source (`npm run build`), superseding PR #25's inline
  hot-patch of `build/index.html`.


- **Mechanism (old Blockly):** flyout blocks call `Blockly.BlockSvg.prototype.addSelect` on
  `mouseover`, which **re-appends the block's `<g>` SVG group** to the canvas root to move it to
  the front. Current Chrome sends the following `mousedown` to the **parent group** instead of
  the re-appended block, so no block could be dragged out of the toolbox.
- **Workaround (pinned 2017 Blockly):** override `addSelect` — for `this.isInFlyout` blocks,
  only apply the `blocklySelected` class via `Blockly.addClass_` and skip the DOM re-append
  (flyout blocks never overlap, so z-order is irrelevant). Guarded by `if (Blockly.BlockSvg)`.
- **Verified:** the patch compiles into the bundle (pattern `BlockSvg.prototype.addSelect=
  function(){if(this.isInFlyout)return void n.addClass_(this.svgGroup_,"blocklySelected");…}`
  found in `main.1ccb1230.js`). **QA PASSED 2026-12-16: manual drag test in real Chrome and
  Firefox ✅** (jsdom cannot exercise drag/hit-testing; `npm test` mocks `./blockly`, so this
  patch is invisible to the suite by design).
- **Reusable QA from @hanming5:** his PR ships a headless-Chrome (puppeteer-core) drag test —
  drags the first block of six toolbox categories and counts created blocks, before vs. after.
  Adopt this exact script as the acceptance test for §3.2 checks (see Phase-2 item 2 below).
  He also confirmed `react-scripts build` works on Node 24 with
  `NODE_OPTIONS=--openssl-legacy-provider` (a useful fallback if the old toolchain ever needs
  a forced rebuild on newer Node; on this machine Node 26 built *without* the flag).

**Consequences for this migration plan:**

1. **Branch ordering:** RESOLVED — the fix is on `master` (tip `2b2f0b8`); `modernization_2026`
   is rebased onto it. Phase 1 (Vite/React 18) must be based on this **post-merge `master`** so
   the `src/blockly.js` fix is in the toolchain baseline.
2. **Phase 2 (Blockly v13 port):** the monkey-patch targets **internal, minified names that
   do not exist in modern Blockly** — it *must not* be carried over blindly. Add an explicit
   acceptance test to Phase 2's checklist: *"drag blocks out of the toolbox in Chrome on v13"*;
   if it passes unpatched, delete the workaround (modern renderer no longer re-appends on hover);
   if it fails, reimplement against the v13 selection API.
3. **Phase 4:** DONE LOCALLY (2026-12-16): merged to `master`; Firefox-only warning deleted in
   `2b2f0b8` (attribution lives solely in the author field — kept minimal by maintainer choice).
   REMAINING (manual, by maintainer): `git push origin master` (deploys GitHub Pages), close
   issue #24, and close PR #25 with the one-line thank-you (see §10).
   If `pr-25` is ever merged afterwards anyway, keep the compiled-bundle version of `build/`,
   not the hand-patched one.
4. **Contributor-credit pattern (reuse for future external fixes):** identical code → commit it
   with `--author="<contributor name <email>>"` + a message stating adoption and divergence;
   put the maintainer's own changes (here: the rebuild) in separate commits; reference their
   PR/issue in both commit bodies and the new PR body; GitHub *mentions* belong in PR
   conversations, not commit messages (they don't notify there).

---

## 4. Phased plan

> Ground rules for every phase: work on a branch (or `opencode` worktree), keep
> `pnpm run build && pnpm vitest run` green before merging, one PR per phase, tag the merge commit.

### Phase 0 — Safety net (do first, regardless of ambitions) — **DONE 2026-12-19**

1. ✅ Committed verified state (incl. `src/setupTests.js` + `src/App.test.js`) and tagged
   `v0.3.23-known-good` on `586711c` (`modernization_2026`); re-verified on Node 26 before
   tagging: `pnpm test` ✅ 1/1 · `pnpm run build` ✅ compiled.
2. ✅ Lockfile: **pnpm** (`pnpm-lock.yaml`, pnpm 11); `codemirror@^5.65.21` declared explicitly
   (was phantom via `react-codemirror`). Full `pnpm install` validated (exit 0, tests + build
   green on the pnpm tree). `core-js`/`es5-ext` postinstall scripts approved via
   `allowBuilds` in `pnpm-workspace.yaml` (pnpm ≥10 blocks dep scripts by default; without
   this the install exits non-zero). Note: the lockfile resolves newer in-range versions
   (`react-dom` 15.7.0, `react-split-pane` 0.1.92, `react-tabs` 1.1.0) — hence the rebuilt
   bundle hashes differ; the committed `build/` stays the QA-passed bundle.
3. ✅ `test/README.md` added: fixtures are the Phase-2 golden corpus; don't edit them to
   match new generator output.
4. ✅ **Dev-server patch (2026-12-19):** `pnpm start` crashed on Node 26 with
   `Error: No such module: http_parser` — webpack-dev-server 2.4.5 eagerly requires
   `spdy` → `http-deceiver` → `process.binding('http_parser')`, an internal removed in
   Node 12, although spdy is only used for the HTTPS branch. Fixed with a committed pnpm
   patch making the require lazy: `patches/webpack-dev-server@2.4.5.patch` +
   `patchedDependencies` in `pnpm-workspace.yaml` (shipped by
   `pnpm install --frozen-lockfile`). `pnpm start` ✅ serves at :3000 on Node 26.2.0.
   This invalidates the header's original "npm start ✅" claim for the pnpm tree.
   Setup/testing guide: `RUN_LOCALLY.md`.

### Phase 1 — Toolchain + React 18 (no behavior change)

Goal: same app, same Blockly, modern dev stack. Steps:

1. `pnpm remove react-scripts`; `pnpm i -D vite @vitejs/plugin-react vitest jsdom`;
   `pnpm i react@^18.3.1 react-dom@^18.3.1`.
2. **`index.html` → project root**: replace `%PUBLIC_URL%` with `/BlocksIDE/build/` (or
   `%BASE_URL%` via Vite), add `<script type="module" src="/src/index.jsx"></script>`.
   Keep `public/favicon.ico`, `public/manifest.json` (Vite serves `public/` like CRA).
3. `vite.config.js`:
   ```js
   import { defineConfig } from 'vite';
   import react from '@vitejs/plugin-react';
   export default defineConfig({
     base: '/BlocksIDE/build/',      // mirrors the old "homepage"
     plugins: [react()],
     build: { outDir: 'build' },     // keeps GH-Pages folder name
     server: { port: 3000 },
   });
   ```
4. Rename `src/index.js → index.jsx`, `src/App.js → App.jsx` (both contain JSX).
5. React-18 edits: `createRoot` in `index.jsx`; `componentWillMount →
   UNSAFE_componentWillMount` in `App.jsx:14`.
6. **Snap shim** (replaces the webpack-only inline loader at `App.jsx:11`):
   ```js
   // src/lib/snap-global.js
   import Snap from 'snapsvg/dist/snap.svg.js';
   window.Snap = window.Snap || Snap;   // old Blockly reads window.Snap
   export default window.Snap;
   ```
   In `App.jsx`: `const Snap = require('./lib/snap-global').default;` → import it.
   Verify `Blockly1` toolbox drag/zoom still works in Firefox + Chrome before moving on.
7. Old Blockly on Vite: keep `require('../node_modules/node-blockly/browser-raw.js')`
   (CJS works via Vite's dep-optimizer); `src/blockly.js` stays otherwise untouched.
8. **Editor swap:** `react-codemirror` → `react-codemirror2` (still CodeMirror 5).
   `Editor1.jsx:38` / `Editor2.jsx:29` change from `this.editor.codeMirror` to
   `this.editor.getCodeMirror()`; props/options stay. Keep explicit `codemirror@5` imports.
9. Tests → Vitest: `vitest.config` via the same `vite.config.js`
   (`test: { environment: 'jsdom', setupFiles: './src/setupTests.jsx' }`), `jest.mock →
   vi.mock`, `it → test`. The three mocks in `src/setupTests.js` port 1:1 (the snapsvg *virtual*
   mock is deleted — no longer needed once the shim exists; the `./blockly` stub and the
   `react-codemirror` stub rename their target to `./blockly` and `react-codemirror2`).
   Add the `ParentNode.append` polyfill as a **jsdom setup file** (still needed — jsdom's
   support for `append` on elements was only added recently; keep the guarded polyfill either way).
10. DoD: dev server works; GH-Pages build output byte-comparable in behavior; vitest green;
    manual smoke in Firefox **and** Chrome (if the Chrome failure from the README also fixes
    itself here, note it — otherwise it belongs to Phase 2).

Estimated: 1–2 days. Rollback: revert the branch — nothing above changes app logic.

### Phase 2 — Blockly v13 port (the project, not a dependency bump)

**DONE 2026-12-20** (branch `phase-2-blockly13`, incl. browser-QA fixes; see CHANGELOG.md).
Execution record: golden/generator suites first (4fbb648), then dependency swap + compat
layers (`addsub.js`, `fork-blocks.js`/`fork-msgs.js`, `generator-compat.js`). Browser QA
found and fixed three port misses: the facade must be blockly's live CJS namespace object
(not an ESM re-export copy — `vite.config.mjs` forces require-first conditions), v13's
`svgResize` needs the workspace argument, and typing-in-editor caret resets. The one
golden drift (code_paths1 trailing-comment order) was characterized as a pre-existing
walk1 numeric-id collision bug and later FIXED at the source in Phase 4 (see Unreleased).

Prerequisite: Phase 1 merged. Steps:

1. **Golden tests first** (see §5): capture blocks↔JS round-trip outputs for all
   `test/code_*.js` fixtures on the *old* stack (the app runs them headlessly through
   `parseCode` + `Blockly.JavaScript.workspaceToCode`; `node-blockly` even ships a Node entry
   (`_blockly.js`) to run them without jsdom). Commit the outputs as expected files.
2. `pnpm remove node-blockly snapsvg imports-loader && pnpm i blockly@^13`.
3. Rewrite `src/blockly.js` to the modern ESM entry points:
   ```js
   import * as Blockly from 'blockly/core';
   import 'blockly/blocks';              // standard block definitions
   import {javascriptGenerator} from 'blockly/javascript';
   // Locale: since v10, Msg lives in category modules (blockly/msg/en, .../math, etc.);
   // register them with Blockly.setLocale per the current v13 docs (exact signature
   // changed twice since v10 — verify against https://docs.blockly.com during porting).
   ```
   and register `bi_blockly` blocks/generators against `javascriptGenerator`.
4. Port per the table in §3: `goog`→`utils.xml`, `domToWorkspace` arg-order swap,
   `cleanUp_`→`cleanUp`, drop `svgResize`, local hue constants for removed `HUE`,
   remap `Msg` keys, delete Snap shim.
5. Choose renderer (`gerber` is the conservative default; `zen` is newer) and rework
   `src/App.css` Blockly/Snap-era style overrides.
6. Run the golden suite; diff outputs; fix generator regressions until parity
   (whitespace-normalized). Anything intentionally different gets documented in `TODO.md`-style notes.
7. Optional but recommended while in there: move the 380-line toolbox XML string in
   `Blockly1.jsx:35-417` to a JSON toolbox module.

Estimated: 3–8 days depending on how deep custom-block rendering quirks go. Rollback:
the old stack remains fully tagged; Phase 2 touches only `src/blockly.js`,
`src/lib/bi_blockly/**`, `src/lib/js2blocks.js` (Blockly-namespace bits), and styles.

### Phase 3 — Library modernization

**DONE 2026-12-21** (branch `phase-3-libraries`). acorn 5→8 (`ecmaVersion:'latest'`;
duplicate top-level function declarations kept legal via an eval-semantics Parser subclass,
since acorn 8 correctly flags them as module errors), CodeMirror 5→6 (`@uiw/react-codemirror`
with a small view adapter preserving `_BIDE.editorN.setValue()` call sites), `file-saver@^2`,
`react-tabs@^6` (kills the React-18 lifecycle warning; §4 step 6's remaining console noise
removed too). Q2 (PWA) still open: service-worker registration stays disabled, manifest kept.

1. **acorn 5 → 8**: in `js2blocks.js:28` use `import * as acorn from 'acorn'`
   (`dynamic import` is native ES2020 — delete `acorn-dynamic-import`; the custom walker is
   an inlined copy of `acorn/dist/walk`, so `acorn-jsx-walk` also goes). Add
   `ecmaVersion: 'latest'` to parse options (`js2blocks.js:1563`). Free win: parses `await`/newer
   syntax, which TODO.md lists as unsupported — re-test those fixtures.
2. **CodeMirror 5 → 6**: `react-codemirror2` → `@uiw/react-codemirror@^4` +
   `@codemirror/lang-javascript`. Editor1/Editor2 rewrite is small (controlled `value`,
   `onChange(string)` instead of CM-events; imperative `setValue` via the component ref's
   `view` — keep a tiny adapter so `_BIDE.editor1/2.setValue` call sites don't churn).
3. `file-saver@^2` (import unchanged), `react-tabs@^6`, `vite-plugin-pwa` *if* offline
   support is actually wanted (else simply remove `registerServiceWorker.js` and `manifest.json`).
4. Update `src/setupTests` mocks accordingly (the CM stub retargets to `@uiw/react-codemirror`).

### Phase 4 — Repo & deploy hygiene

**DONE LOCALLY 2026-12-21** (branch `phase-4-hygiene`). build/ untracked + `.gitignore`;
CI workflow (frozen-lockfile → vitest → build) and Pages artifact-deploy workflow ready —
**activation step for the maintainer: set Pages source to "GitHub Actions" before merging,
or the site will serve the last artifact instead of the committed folder**. Dependabot
enabled; `pnpm audit` clean. CHANGELOG.md added with the project's attribution statement.
§7.4 React 19 intentionally deferred (no user-visible need). The code_paths1 ordering bug
from Phase 2 was fixed at its source here: walk1 now uses Blockly's genUid ids instead of
a colliding local counter.

1. **Stop committing `build/`** (add to `.gitignore`) and replace with a GitHub Actions
   Pages deploy (`actions/configure-pages` + artifact), keeping the site URL by setting
   `base: '/BlocksIDE/build/'` — or move Pages to the repo root URL and update `base`,
   `homepage`, and the README link together (needs one coordinated release; check the current
   Pages source setting first).
2. CI on PRs: `pnpm install --frozen-lockfile` → `vitest run` → golden suite → `vite build`.
3. `npm audit` pass (should now be small), enable Dependabot/Renovate.
4. Consider React 19 after everything above is stable (removes `ReactDOM.render`, adds
   ref-as-prop; low effort for this codebase but no user-visible need).
5. Update README (drop the Firefox-only note if Phase 2 fixed Chrome), bump `version.json`.

---

## 5. Testing strategy (the migration's seatbelts)

1. **Smoke (exists):** the React-18/Vitest port of `App.test.js` — proves the component tree
   mounts with the Blockly/editor doubles.
2. **Golden fixtures (new, Phase 2 prerequisite):** `test/code_*.js` (17 files) + `test/fix/*`
   are already input programs. For each fixture: JS → `parseCode` → `workspaceToCode` →
   whitespace-normalized snapshot; commit as expected output before touching Blockly. Run the
   suite headlessly (node-blockly's `_blockly.js`, then `blockly/core` + a headless workspace).
3. **Generator unit tests:** small vitest cases per custom block family (`bi_for`,
   `bi_class`, `bi_try_catch`, …) asserting generated JS snippets — pins down §3 porting fixes.
4. **Manual browser matrix** per phase: open a real program from `examples/`, drag blocks,
   zoom, generate code, RUN button (eval path in `Layout1b2.jsx:36`). Targets: Firefox, Chrome,
   Edge, Safari. The classic renderer's removal in v11+ makes visual QA non-optional.
5. After Phase 1, add all of the above to CI so every subsequent step is guarded.

> **Status (Phase 1, branch `modernization_2026`):** items 2–3 are implemented —
> `test/golden.test.js` (17 snapshots in `test/__snapshots__/`), `test/generators.test.js`
> (22 cases), both driven by `test/helpers/blockly-stack.js`. That helper assembles the
> stack from `node-blockly/browser-raw.js` (the app's bundle), **not** `_blockly.js` as
> item 2 sketched: probing showed the node build's `goog.dom.createDom` returns XML-shim
> nodes without `ParentNode.append`, which `src/lib/js2blocks.js` requires (line 440).
> It runs a bare `Blockly.Workspace` with a no-op `cleanUp_` (a WorkspaceSvg-only visual
> re-layout that cannot affect `workspaceToCode` output). Phase 2 retargets the helper
> only — blockly/core, plus re-check the `cleanUp_` and `domToWorkspace` assumptions.

---

## 6. Alternatives considered

| Option | Verdict |
|---|---|
| **Stay on CRA, `react-scripts` 1→5** | Rejected: CRA 5 is also deprecated maintenance-only, still webpack/Jest27-era, and the 1→5 jump (webpack 5, Jest 27, ESLint 8) is nearly as much work as Vite with a shorter runway. |
| **Big-bang upgrade of everything at once** | Rejected: when the app breaks you can't tell toolchain from React from Blockly from CodeMirror; each has independent failure modes on this codebase. |
| **Blockly first, toolchain later** | Rejected: modern `blockly` ships ESM + modern JS syntax that the webpack 2 / Babel 6 in react-scripts 1.0.6 largely cannot consume; the toolchain must move first anyway. |
| **Rewrite on React 19 + TS + Next.js now** | Overkill: no routing/SSR needs (pure client-side IDE), and mixing framework/typing churn into the Blockly port compounds risk. Revisit after Phase 4 if desired. |
| **Vendor the old Blockly files into the repo and stop upgrading** | Viable *fallback* if Phase 2 stalls: `node-blockly/lib/*.js` are plain files you can copy into `src/vendor/` (removing the git dependency) and run on Vite forever short-term. It only defers the security/maintenance debt — not recommended beyond a stopgap. |

## 7. Top risks & mitigations

1. **Phase 2 correctness** — generator output drift → golden fixtures (§5) before any port commit.
2. **`domToWorkspace` argument-order swap** (§3) — verified against the actual old bundle; add a
   unit test that would fail if args are swapped (e.g. blocks actually appear).
3. **Renderer/visual regression** — schedule explicit visual QA, don't diff-only.
4. **Custom block API drift** (`bi_blockly.js` 1,013 lines) — port block-by-block against the
   official migration guides (v10 is the big breaking release: HUE/Msg/field-validator changes).
5. **Saved-user XML incompatibility** (§3.1) — make an explicit product decision in Phase 2.
6. **GH Pages breakage during Phase 4** — sequence the deploy-action switch and `build/`
   untracking in one PR; verify Pages source setting before removing the committed folder.
7. **Lockfile surprises on other machines** — after Phase 0, everything installs from the
   committed lockfile (`pnpm install --frozen-lockfile`), removing the current ad-hoc
   `node_modules` drift.

## 8. Open questions (need product answers before/within phases)

1. Does anything besides syntax highlighting need CodeMirror addons (linting, search)?
   (Affects CM6 extension list in Phase 3.)
2. Is offline/PWA support actually needed, or should the service worker just be deleted?
3. Any users with saved `.xml`/blocks exports from the old app (→ §3.1 migration decision)?
4. TypeScript: interested post-Phase-4? (Blockly v13 ships its own types; the `lib/` code
   would benefit most from typing *after* the port settles.)
5. Keep repo URL layout (`/BlocksIDE/build/`) for the GitHub Pages site, or clean it up in Phase 4?
6. ~~Has the `fix_chrome_flyout_drag` bundle been drag-tested in real Chrome and Firefox?~~
   **RESOLVED 2026-12-16:** passed both browsers; merged to master, README updated (§3.2).

## 9. Key files reference

| File | Lines | Role / phase touched |
|---|---|---|
| `src/lib/js2blocks.js` | 1,571 | JS→AST→Blockly-XML; acorn (P3), `goog`/`domToWorkspace`/`cleanUp_` (P2) |
| `src/lib/bi_blockly/blocks/bi_blockly.js` | 1,013 | ~25 custom blocks (P2) |
| `src/lib/bi_blockly/generators/javascript/bi_blockly.js` | 639 | generator registrations (P2) |
| `src/components/Blockly1.jsx` | 478 | `Blockly.inject`, toolbox XML, resize (P2/P3) |
| `src/blockly.js` | 22 | the single Blockly entry seam (P2 rewrite) |
| `src/App.jsx` (from `.js`) | 74 | Snap require + globals + `componentWillMount` (P1) |
| `src/components/Editor1/2.jsx` | 66/55 | CM wrapper (P1: react-codemirror2 → P3: CM6) |
| `src/setupTests.js` | 121 | jsdom mocks/polyfills (P1 port to Vitest) |
| `test/*.js` | 17+2 | golden fixtures (P2 prerequisite) |

## 10. GitHub actions after push (final minimal wording)

- Close **PR #25** with: *Landed as `1b368a0` (authored by you) after rebuilding the bundle from
  source — thanks!*
- **Issue #24**: the push shows the `1b368a0` reference on it; close with a one-line note that
  the fix is deployed (Chrome + Firefox QA passed 2026-12-16).
