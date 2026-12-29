# BlocksIDE Modularization — Options & Plan Sketch

Brainstorm document (2026-12-28): how to make BlocksIDE more modular, with the
concrete use case of integrating MakerSCAD functionality as a package.

Status: Phase 0 implemented on branch `phase0-modularization` (2026-12-29,
see §8). Phases 1-2 pending the decisions below.

---
Notes JCOA:
Allow BlocksIDE to create packages like MakerSCAD.
- Block factory, add js code with comments to generate blocks. Block icon, buttons (like open editor). Maybe it is enough to allow this on function definition blocks? Maybe also on class blocks? Round trip will work when 
- Extend to Typescript with the advantages that types give, like generating a list of compatible blocks when adding a block into a field (maybe with right click context menu)

Also round trip to design GUI layouts, panes, menus, side bars. Also test it by creating MakerSCAD.

Other editors, poliline editor to SVG (round trip too), properties editor, and in the future other editors like 3D editor. All with round trip, code that generates SVG, properties, ... or JSON or similar files for example for properties.

Even BlocksIDE itself should be possible to be created on BlocksIDE.

Investigate load save options. Like modules, etc. Difference between Desktop app and Webapp.
Write the gap to achieve this.

AI Pane (terminal)
Take Blood language as inspiration on how to present documentation (language definition and help) to the AI agents.

---

## 1. Current state

### BlocksIDE (v0.4.0)

React 19 + Vite + Blockly 13, recently migrated from CRA/node-blockly.

- Entry: `src/index.jsx` -> `App.jsx` -> `Layout1` (Header + `Split1`).
- `Split1` -> `Split1a` (Blockly1 + console1) + `Split1b` (Tabs1 + Layout1b2).
- `src/blockly.js` assembles the Blockly namespace via install functions that
  take `Blockly` as a parameter — a seed of a plugin API:
  - `installAddSub` (lib/addsub.js)
  - `installGeneratorCompat` (lib/generator-compat.js)
  - `biBlocks` / `biBlocksJS` (lib/bi_blockly/...)
  - `installForkBlocks` (lib/fork-blocks.js)
- `src/lib/js2blocks.js`: acorn-based JS -> blocks converter (round-trip).
- Coupling points to break:
  - Globals: `window._BIDE`, `window.Blockly`, `window.console1`.
  - Toolbox XML hardcoded in `src/components/Blockly1.jsx`.
  - `.js`-only open/save hardcoded in `src/components/Header.jsx`.
  - Fixed layout (Header + splits + tabs/editors).
- `pnpm-workspace.yaml` already exists (only `allowBuilds` right now) —
  monorepo groundwork is half-laid.
- WISHLIST.md already asks for it: "Support modules. Support extensions."

### MakerSCAD (MakerMex/MakerSCAD)

GPL-3.0, Polymer web components, old Blockly (`goog.provide` era), three.js +
dat.gui + MQTT. Its README already anticipates this work: "A major update of
this software may use BlocksIDE project by the same author as foundation."

Pieces worth extracting:

- `lib/mm_blockly/blocks/*`: mm blocks (mm_text_append, mm_xyz, mm_list_xyz,
  mm_code_part, mm_code_line, polygon/editor/asset mutators, three.js helpers).
- `lib/mm_blockly/generators/javascript/*`: JS generator for the mm blocks
  (pre-v10 API: `Blockly.JavaScript['mm_xyz'] = function(block) {...}`).
- `lib/main.js`: glue code (blocks -> code -> eval -> three.js scene).
- Name + block icons are trademarked (MakerMex): branding must stay on the
  pack side, never in the core.

---

## 2. The "package" model

A package (block pack) consists of four things:

| Piece | Direction | Current state |
|---|---|---|
| Block definitions (`Blockly.Blocks['mm_cube'] = ...`) | — | Works today via `install*` functions |
| Categories (toolbox fragments) | — | Toolbox XML is hardcoded; needs a merge registry |
| Generator handlers (`Blockly.JavaScript.forBlock['mm_cube']`) | blocks -> JS | Works via `forBlock` registration |
| Round-trip mapping (JS -> blocks) | JS -> blocks | **No extension point exists** |

Sketch of a pack manifest:

```js
// @makermex/makerscad-blocks (GPL-3)
export default {
  name: 'makerscad',
  blocks:     (Blockly) => { /* Blockly.Blocks['mm_cube'] = ... */ },
  generators: (Blockly) => { /* Blockly.JavaScript.forBlock['mm_cube'] = ... */ },
  toolbox:    `<category name="3D">...</category>`,
  js2blocks: {
    // name-keyed: cube(...) -> mm_cube block
    call: { cube: { type: 'mm_cube', fields: {...}, values: {...} } },
    // shape-keyed: [a, b, c] -> mm_xyz (only when unambiguous)
    shape: { ArrayExpression: ... }
  }
}
```

Core side:

```js
const ide = createIDE({ packs: [makerscadPack] })
```

### Round-trip gap (important)

`js2blocks.js`'s `funcs` map is keyed by **AST node type**, and every
`CallExpression` falls back to a generic `bi_call_editable` /
`bi_call_editable_return` block (function name stored as a `NAME` field).
Loading MakerSCAD code today would "work" but **degrade**: `cube(...)` becomes
a generic editable-call block, not a dedicated `mm_cube` block.

Two wrinkles found in the MakerSCAD generator:

1. Some mm blocks emit **array literals**, not calls — e.g. `mm_xyz` ->
   `[x, y, z]`. The mapping hook cannot be keyed only by function name; it
   must also match **AST shapes** (ArrayExpression, etc.).
2. The old generator uses the pre-v10 API (`Blockly.JavaScript['mm_xyz'] =
   ...`); porting to `forBlock` is mechanical but required.

So the plan needs one new extension point: a **js2blocks mapping registry**
where a pack declares name-keyed and shape-keyed mappings (see manifest
above). Without it, MakerSCAD code round-trips only in degraded form.

### "Leave common blocks untouched"

- The core keeps standard Blockly blocks (math, logic, loops, text, lists,
  variables, procedures) **plus** the `bi_` family (BlocksIDE's own
  JS-coverage blocks). Nothing changes for them.
- The MakerSCAD pack only *adds* `mm_*` blocks and its own category; the
  toolbox merge (core categories + pack categories) keeps common blocks
  intact.
- Pack blocks can freely use standard blocks as shadow inputs (e.g. a
  `math_number` inside an mm block) — no modification needed.

---

## 3. Modularity options

### Option A — pnpm monorepo with multiple packages

`packages/core` (headless engine: Blockly assembly, block-pack registry,
generator registry, js2blocks mapping registry, event bus),
`packages/react-ui` (parameterized components), `packages/bi-blocks` (the bi_
pack), `apps/web`.

- Clean boundaries, independent versioning, publishable
  (`@blocks-ide/core`), workspace file already exists.
- More moving parts: per-package build config (Vite lib mode), import-path
  discipline, CI matrix.

### Option B — single package + plugin API

Keep one repo/package, expose `createIDE(config)` and
`registerBlockPack(pack)`; the current app becomes a thin consumer.

- Least migration friction, no publish overhead, fastest to realize.
- Everything ships together; weaker enforcement of boundaries; MakerSCAD's
  GPL code cannot live in the same published artifact as the Apache core
  without license mixing.

### Option C — decouple in place first, split later

Do the refactors below *within* the current repo; only split into packages
when a second consumer (MakerSCAD) actually exists ("extract when the second
consumer appears").

- Lowest risk, no churn; the install-function pattern already points this way.
- Boundaries are conventions, not enforced; risk of the app re-coupling things.

### Option D — web-components shell

Expose the IDE as custom elements so non-React consumers (MakerSCAD's Polymer
heritage, or the external *Scriptly* fork that is explicitly "focused on
embeddability") can embed it.

- Framework-agnostic, matches MakerSCAD's history.
- Significant extra work on top of React; two rendering worlds to maintain.

### Option E — iframe/micro-frontend embedding

MakerSCAD stays separate and embeds a BlocksIDE build via postMessage.

- Zero coupling changes.
- Worst UX and integration depth; probably not wanted for a real product.

Options A, B and C all assume the package model of section 2. The only
genuinely new work the MakerSCAD use case forces is the **js2blocks mapping
registry** (section 2).

---

## 4. Decoupling work needed regardless of option

1. **Replace globals with an IDE instance**: `_BIDE` -> an object with an
   event bus (`on`/`emit`), passed via React context. Keep
   `window._BIDE`/`window.Blockly` shims for backward compat during the
   transition.
2. **Toolbox registry**: packs contribute toolbox fragments (categories) that
   get merged, instead of one hardcoded XML string in `Blockly1.jsx`.
3. **Generator registry**: `Blockly.JavaScript` is assumed everywhere; make
   the target generator pluggable (JS default, others registered).
4. **File adapter**: open/save currently hardcoded to `.js` in `Header.jsx`;
   make it configurable per project/pack.
5. **Pane/panel registry**: so MakerSCAD can add a "3D view" pane (and the
   WISHLIST's console/AI tabs fall out of the same mechanism).
6. **js2blocks mapping registry**: see section 2 — name-keyed and
   shape-keyed JS -> blocks mappings contributed by packs.
7. **js2blocks as an optional feature**: it is JS-specific (acorn), so it
   belongs to the JS-target config, not the core.
   One aclaration, js2blocks for js round trip as an option but leave the preparation to receive other options like python2blocks, etc.

---

## 5. MakerSCAD integration — two directions

### Direction 1: MakerSCAD as a plugin pack on BlocksIDE (likely intent)

Port mm blocks + generator to the Blockly 13 API, package as e.g.
`@makermex/makerscad-blocks` (GPL-3), register it with the core, plus a
three.js runtime pane.

- Licensing is clean if kept separate: the Apache-2.0 core stays clean; the
  GPL pack is its own package (GPL code must never be pulled *into* the
  Apache package).
- Porting effort is real: old API (`goog.provide`, `FieldTextInput`,
  `ALIGN_RIGHT`, `Blockly.Blocks.texts.HUE`) -> v13 equivalents; the
  generator needs the `forBlock` API.
- Trademark: keep "MakerSCAD" name/icons confined to the pack.

### Direction 2: BlocksIDE as a library consumed by (modernized) MakerSCAD

Extract mm blocks/generator into a package the old app could also use.
Requires the same porting work, but inverts the dependency — more
speculative unless the Polymer app is planned to stay alive.

---

## 6. Suggested incremental path

- **Phase 0**: in-place decoupling (IDE instance + event bus; registries for
  toolbox / generator / files / panes / js2blocks-mapping) — Option C flavor.
- **Phase 1**: split into monorepo (`core` + `react-ui` + `apps/web`) when
  the first external pack is real — Option A.
- **Phase 2**: `makerscad` pack as a separate GPL package/consumer —
  Direction 1.

---

## 7. Open questions

(Decisions below still pending; Phase 0 landed without forcing any of them.)

1. Which modularity approach: decouple in place first (C), straight to
   monorepo (A), or single package + plugin API (B)?
2. MakerSCAD direction: plugin pack on BlocksIDE (1), BlocksIDE as library
   for MakerSCAD (2), or keep both options open?
3. Distribution: publish `@blocks-ide/*` / `@makermex/*` to npm, git-only
   monorepo, or both?
4. Where does the three.js runtime live: inside the makerscad pack, or a
   separate `@blocks-ide/pane-three` package?

---

## 8. Phase 0 — implemented (branch `phase0-modularization`, 2026-12-29)

What landed, mapped to the §6 items:

1. **IDE instance + event bus + context** — `src/ide/ide.js` (`createIDE`,
   `registerTarget`, `installWindowShims`), `src/ide/bus.js` (`createBus`:
   on/off/emit; events `code:changed`, `blocks:changed`, `resize`,
   `file:opened`, `file:saved`), `src/ide/context.jsx` (`IDEContext`,
   `IDEProvider`, `useIDE`). `src/ide/app-ide.js` (`createAppIDE`) wires
   engine + javascript target + shims; `index.jsx` creates it before mount
   and `App.jsx` provides it through context. `window._BIDE` /
   `window.console1` / `window.Blockly` / `window.pane1` / `window.svg1`
   keep working as shims; the IDE instance keeps the legacy shape verbatim,
   so the headless test stack is unaffected.
2. **Toolbox registry** — `src/ide/registries.js` (`toolbox`: fragments
   `{ id, order, xml }` merged by `toXml()`); the core fragment lives in
   `src/ide/targets/javascript-toolbox.js` (extracted verbatim from the old
   hardcoded string in `Blockly1.jsx`). Packs add `<category>` fragments
   with a higher order.
3. **Generator registry** — `generators`: entries `{ id, label, namespace,
   install? }`; `ide.updateWorkspace` emits through `Blockly[namespace]`
   ('JavaScript' by default; a python target would name 'Python' and ship
   an `install(Blockly)` hook). The entry names a Blockly *namespace slot*
   rather than carrying the generator object — `src/blockly.js` stays the
   single source of truth for the JS generator assignment.
4. **File adapter** — `files`: entries `{ id, extensions, accept, save,
   saveGenerated?, open }`; `Header.jsx` open/save go through the active
   adapter (the `.js` handling moved to the javascript target).
5. **Pane registry** — `panes`: entries `{ id, area, title, order,
   component }`; areas `console` / `output` / `editors`; `PaneHost.jsx`
   renders the console area, `Tabs1`/`Tabs2` render theirs; built-ins
   registered by `src/panes.js` (`registerBuiltinPanes`): ConsolePane,
   OutputPane1, HelpPane, Editor1, Editor2. A pack adds a pane (e.g. a
   MakerSCAD "3D view") the same way, without touching the layout.
6. **js2blocks optional** — `converters`: entries `{ id, language, parse }`;
   `ide.parseCode()` delegates to the active converter and is a no-op when
   none is registered. The javascript target registers js2blocks; a future
   python target registers python2blocks the same way (the core never
   imports a converter).

Verification: all 63 tests pass; production build OK.