# Changelog

All notable changes to BlocksIDE are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the
project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).
The modernization assessment and rationale (MIGRATION.md) were retired after the
migration landed; they remain recoverable from git history.

BlocksIDE was created by Juan Carlos Orozco (Apache 2.0). The v0.4.0 migration
(Phases 0–4, December 2026) was executed with AI assistance; design direction,
review, browser QA and all decisions remained human-led.

## [Unreleased]

### Added
- **Phase 0 modularization** (MODULARIZATION.md §6, branch
  `phase0-modularization`): an IDE instance (`src/ide/`) replaces the
  `window._BIDE` bootstrap — one object with an event bus, five extension
  registries (toolbox / generators / converters / files / panes) and the
  legacy state shape kept verbatim. `window._BIDE` / `window.console1` /
  `window.Blockly` remain as shims during the transition. The javascript
  target (`src/ide/targets/`) owns the toolbox fragment, the generator
  namespace slot, the js2blocks converter and the .js file adapter — a
  python target or a MakerSCAD block pack registers the same way; js2blocks
  is now an optional feature (the core no longer imports it). Built-in panes
  (console1, pane1, help, JS Editor, JS Generated) render from the pane
  registry, so a pack can add a "3D view" pane without touching the layout.

### Changed
- **Components consume the IDE through React context** (`IDEContext`)
  instead of reaching for globals; the toolbox is assembled from the toolbox
  registry instead of one hardcoded XML string; open/save go through the
  file adapter registry; the output/editor tabs render from the pane
  registry.
- **GitHub Pages deploy switched from branch-based to GitHub Actions
  artifact** (WISHLIST Tier 2): `build/` is no longer committed (now
  gitignored); a new `.github/workflows/pages.yml` builds from source on
  every push to `master` (plus manual `workflow_dispatch`) and publishes
  the artifact. The site moves to the `/BlocksIDE/` root
  (https://jc-orozco.github.io/BlocksIDE/), so the Vite `base` and the
  `package.json` `homepage` follow; existing `/BlocksIDE/build/`
  bookmarks 404 (accepted). Rollback point: tag `pre-artifact-deploy`.

## [0.4.1] - 2026-12-26
Post-v0.4.0 fixes and features, developed on branches `fix-indirect-eval`
and `top-blocks-connected` and merged to `master` with `--no-ff`.

### Added
- **Dynamic `import()`**: two new value blocks in the Advanced js toolbox
  category — `bi_await` and `bi_import_dynamic`. The parser now preserves
  top-level `await` (previously silently dropped) and maps `import('...')`
  to a block; `bi_run()` wraps await-containing generated code in an async
  IIFE with a `.catch`, so library-loading examples run straight from the
  editor.
- **CDN examples**: `examples/svgjs1.js` (SVG.js) and `examples/three1.js`
  (three.js + OrbitControls) load their libraries at runtime via jsDelivr
  `+esm` dynamic imports (versions pinned).

### Changed
- **Top blocks connect**: top-level statements now chain into one connected
  stack by default (`walk1`'s `joinTopBlocks`, enabled in `parseCode`)
  instead of floating as separate x/y-stamped blocks. Accepted tradeoff:
  the blank line between top-level statements in generated output came from
  the floating path's `code.join('\n')`, so a chained stack emits a single
  `\n` — golden snapshots were regenerated deliberately after verifying
  every drift was purely blank-line removal. The structure tests in
  `order.test.js` now walk the next chain instead of asserting top-block
  count / y-spacing.

### Fixed
- **Indirect eval**: generated code runs via `(0, eval)(...)`, clearing the
  bundler's direct-eval warning.
- **`examples/BlocklyXML1.js`**: `Blockly.mainWorkspace` →
  `Blockly.getMainWorkspace()` (the property was removed in Blockly v13).

### Removed
- Superseded examples: `snapsvg1.js`, `snapsvg2.js`, `BlocklyXML2.js`.

### Docs
- MERGE_GUIDE.md (as-executed manual steps + Pages source explanation),
  WISHLIST Pages-deploy strategy note and the special-comment disconnect
  opt-out idea, TODO post-merge follow-ups.

## [0.4.0] - 2026-12-24
The Blockly v13 port plus library and repo modernization (MIGRATION.md Phases 2–4),
developed on branches `phase-2-blockly13`, `phase-3-libraries` and `phase-4-hygiene`.

### Changed
- **Blockly**: replaced the patched `node-blockly` fork (2017-era bundle) with the
  official `blockly@^13.5.1`. Compatibility is preserved byte-for-byte against
  golden-output tests through four new layers: `src/lib/addsub.js` (the fork's
  AddSub dynamic-input machinery), `src/lib/fork-blocks.js` + `src/lib/fork-msgs.js`
  (the fork-only lists/maps block families and their i18n), and
  `src/lib/generator-compat.js` (fork-parity comment emission, blank-line handling
  and parenthesization in the JavaScript generator).
- **Editors**: CodeMirror 5 → 6 via `@uiw/react-codemirror`; the legacy imperative
  `window._BIDE.editor1/2.setValue()` surface is kept behind small CM6 view adapters.
- **Parser**: acorn 5 → 8; `ecmaVersion: 'latest'` enables modern syntax
  (top-level await, private fields, optional chaining at parse level). Duplicate
  top-level function declarations keep working through an eval-semantics parser
  subclass (they were silently accepted by acorn 5 but are real ES-module errors now).
- **Dependencies**: `file-saver` ^2, `react-tabs` ^6 (removes the React-18
  `componentWillReceiveProps` warning).
- **Pages hosting**: the site keeps serving the committed `build/` folder from
  `master` at `/BlocksIDE/build/` (MERGE_GUIDE.md §1b Decision B: Option 1 —
  the CI artifact workflow was evaluated and not adopted); layout CSS retargeted
  to CodeMirror 6 (`.cm-theme`/`.cm-editor`).

### Fixed
- Chrome toolbox drag regression inherited from the v13 swap: the injected facade
  must be the live engine namespace (`vite.config.mjs` forces blockly's CJS
  entrypoints); previously detached copies broke `svgResize` and field classes.
- `svgResize` now receives the workspace argument required by v13.
- JS editor caret jumped to end-of-document when typing mid-code.
- Known pre-existing bug characterized during Phase 4 and fixed before release:
  a file-final trailing comment emitted at an engine-dependent position because
  walk1 assigned numeric block ids — see the bullet below and the note in
  `test/golden.test.js`.
- Adjacent top-level statements no longer swap order in the block canvas after
  typing or pressing "SYNC: JS Editor <- JS Generated" (TODO item). The two var
  blocks in e.g. `var i = 10` / `var b = 20` appeared reversed on screen even
  though the generated code kept them in source order. Root cause: walk1 stamped
  consecutive top-level blocks only 10px apart, but a rendered statement block is
  ~40-50px tall, so in a live WorkspaceSvg they OVERLAP; Blockly's collision
  re-layout then nudges same-x overlapping tops apart and can flip which one sorts
  first, reversing their position order. The headless bare Workspace used by tests
  applies x/y verbatim with no collision handling, so it never reproduced this —
  every isolated parse/generate check showed correct order. Fix: the top-level y
  stride was widened to 200px (`STMT_STRIDE`) so floating tops can never overlap.
  Only the coordinate magnitude changes, never relative order, so workspaceToCode
  output is byte-identical (all golden snapshots pass unchanged); pinned by a new
  order.test.js case asserting non-overlapping, source-ordered top-block spacing.
- Comment round trips are idempotent: `code -> blocks -> code` no longer adds a
  space to comments on every pass (TODO item; also for comments inside loop/if
  bodies, which share the same path). Root cause: acorn hands walk1 the raw body
  after "//" (" hello" for `// hello`), and the generator emitted "// " + stored
  body — so each pass compounded one more leading space, unbounded. The fix trims
  each collected comment line ONCE at capture time in js2blocks' newNode(), where
  the space is introduced; trimming only in the generator was not idempotent
  because the next parse re-collected the emitted text with a fresh space added
  back by walk1. All fixture snapshots were regenerated deliberately after this
  change (they had baked in the historical double spaces).
- Code -> blocks no longer scrambles top-level statements/comments. Root cause:
  walk1 assigned its own numeric ids ("0", "1", ...) while Blockly generates
  unique uids; the two id spaces collide in Blockly's process-wide block
  registry, so on every re-parse blocks were silently re-uided, <comment>
  elements landed on foreign blocks, and layout stamps went to the wrong XML
  children (a trailing file-final comment could sort ahead of the first
  statement). js2blocks now uses Blockly's own genUid() for every block, tags
  only untagged top-level elements with a monotonic y slot, and gives the
  trailing bi_comment block an explicit position below all statements. Fixes
  the code_paths1 golden drift at its source (the old numeric-id scheme also
  explains MIGRATION.md §3.1's saved-XML id concerns).

### Removed
- `snapsvg`, its eve/snapsvg pnpm patches, the `snap-global` shim and the webpack
  `imports-loader` hack (modern Blockly no longer bundles Snap.svg).
- `acorn-dynamic-import` and `acorn-jsx-walk` (native dynamic import since ES2020;
  the walker was already an inlined copy).
- Remaining `console.log` debug noise in Header/Tabs components.

### Added
- Test seatbelts: `test/golden.test.js` (17 round-trip snapshots captured on the
  old stack *before* any Blockly change), `test/generators.test.js` (22 per-family
  generator cases pinning quirks), `test/modern-syntax.test.js` (acorn 8 behavior
  characterization). Golden suite runs in CI so snapshot drift fails builds.
- GitHub Actions: PR/branch CI (`install --frozen-lockfile` → `vitest run` → build),
  Dependabot (npm + actions, monthly).
- `PHASE2_PORTING_PLAN.md`: the Phase-2 execution plan kept as an implementation record (later retired; recoverable from git history).

## [0.3.x] - 2026-12-19 (toolchain groundwork, MIGRATION.md Phases 0–1)
Landed on branch `modernization_2026` (tagged base: `v0.3.23-known-good`) before the
0.4.0 line; version number unchanged at the time — grouped here for history.

### Fixed
- Dragging blocks out of the toolbox flyout in Chromium (#24), root-caused and
  credited to Han Ming (merged earlier, 2026-12-16); README retired the
  Firefox-only warning accordingly.
- Debug console noise and manifest icon corrected in the then-committed bundle.

### Changed
- Toolchain: Create React App (webpack 2) → Vite 8; React 15-era API usage → React 18
  (`createRoot`, renamed unsafe lifecycles); Jest → Vitest.
- Editors moved from `react-codemirror` to `react-codemirror2` (intermediate step,
  superseded by CodeMirror 6 in 0.4.0).

### Added
- pnpm lockfile (pnpm 11) as package manager of record; Node 26 dev-server fix
  (lazy-`require` spdy in webpack-dev-server during the transition).
- Test doubles for jsdom (`src/setupTests.jsx`) and a smoke mount test.

[Unreleased]: https://github.com/JC-Orozco/BlocksIDE/compare/master...HEAD
[0.4.0]: https://github.com/JC-Orozco/BlocksIDE/releases/tag/v0.4.0
[0.3.x]: https://github.com/JC-Orozco/BlocksIDE/releases/tag/v0.3.23-known-good
