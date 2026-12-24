# Phase 2: Blockly v13 Port — Execution Plan

## Executive Summary

This document outlines the complete strategy for migrating from the forked `node-blockly` (Blockly v8-era fork with custom AddSub machinery) to official `blockly@^13` (RaspberryPiFoundation/blockly v13.5.1).

**Critical Discovery**: The old `node-blockly` is NOT a vanilla Blockly wrapper — it's a **patched fork** containing ~30 custom methods (`appendAddSub*`, `FieldClickImage`, `moveNumberedInputBefore`, etc.) that don't exist in vanilla Blockly. MIGRATION.md §3's port table is incomplete; this plan accounts for the full fork surface.

## v13 API Survey Results

### ✅ Confirmed Present in v13.5.1

**Core APIs:**
- `Blockly.Blocks` — block registry
- `Blockly.Workspace` — headless workspace (constructor: `new Blockly.Workspace()`)
- `Blockly.WorkspaceSvg` — rendered workspace
- `Blockly.BlockSvg` — rendered block
- `Blockly.Connection` — connection object
- `Blockly.Field` — field base class
- `Blockly.FieldImage` — image field (replaces `FieldClickImage`)
- `Blockly.FieldCheckbox` — checkbox field
- `Blockly.FieldDropdown` — dropdown field
- `Blockly.FieldLabel` — label field
- `Blockly.Generator` — code generator (alias: `Blockly.CodeGenerator`)
- `Blockly.Names` — name database (replaces `variableDB_`)
- `Blockly.Msg` — message dictionary (populated by `setLocale`)
- `Blockly.setLocale` — locale loader
- `Blockly.inject` — workspace injector
- `Blockly.Xml` — XML serialization namespace
- `Blockly.utils` — utility functions
- `Blockly.serialization` — serialization namespace
- `Blockly.common` — common utilities
- `Blockly.svgResize` — SVG resize handler
- `Blockly.getMainWorkspace()` — main workspace accessor (replaces `Blockly.mainWorkspace`)

**Block APIs:**
- `Block.prototype.domToMutation` — instance hook for deserializing mutation state
- `Block.prototype.mutationToDom` — instance hook for serializing mutation state
- `Block.prototype.init` — instance hook for initialization
- `Block.prototype.destroy` — instance hook for cleanup
- `Block.prototype.jsonInit` — JSON-based block definition
- `Block.prototype.decompose` — decomposition for copy/paste
- `Block.prototype.compose` — composition for copy/paste
- `Block.prototype.appendValueInput` — append value input
- `Block.prototype.appendStatementInput` — append statement input
- `Block.prototype.appendDummyInput` — append dummy input
- `Block.prototype.removeInput` — remove input
- `Block.prototype.getInput` — get input
- `Block.prototype.moveNumberedInputBefore` — move numbered input (STILL EXISTS)
- `Block.prototype.setInputsInline` — set inline inputs
- `Block.prototype.setOutput` — set output connection
- `Block.prototype.setPreviousStatement` — set previous connection
- `Block.prototype.setNextStatement` — set next connection
- `Block.prototype.setColour` — set block colour
- `Block.prototype.setTooltip` — set tooltip
- `Block.prototype.setHelpUrl` — set help URL
- `Block.prototype.bumpNeighbours` — bump neighbours (renamed from `bumpNeighbours_`)

**Generator APIs:**
- `CodeGenerator.prototype.forBlock` — block generator registry
- `CodeGenerator.prototype.STATEMENT_PREFIX` — statement prefix (instance property)
- `CodeGenerator.prototype.STATEMENT_SUFFIX` — statement suffix
- `CodeGenerator.prototype.INDENT` — indentation string
- `CodeGenerator.prototype.INFINITE_LOOP_TRAP` — infinite loop trap
- `CodeGenerator.prototype.ORDER_OVERRIDES` — order overrides
- `CodeGenerator.prototype.workspaceToCode` — workspace to code
- `CodeGenerator.prototype.valueToCode` — value to code
- `CodeGenerator.prototype.statementToCode` — statement to code

**XML APIs:**
- `Blockly.Xml.workspaceToDom` — workspace to XML DOM
- `Blockly.Xml.domToText` — DOM to text
- `Blockly.Xml.textToDom` — text to DOM
- `Blockly.Xml.domToPrettyText` — DOM to pretty text
- `Blockly.Xml.domToWorkspace` — DOM to workspace (signature: `(xml, workspace)`)
- `Blockly.Xml.blockToDom` — block to DOM
- `Blockly.Xml.blockToDomWithXY` — block to DOM with coordinates
- `Blockly.Xml.variablesToDom` — variables to DOM
- `Blockly.Xml.domToVariables` — DOM to variables

**Workspace APIs:**
- `Workspace.prototype.cleanUp` — clean up workspace (replaces `cleanUp_`)
- `Workspace.prototype.getTopBlocks` — get top blocks (replaces `topBlocks_`)
- `Workspace.prototype.getAllBlocks` — get all blocks
- `Workspace.prototype.newBlock` — create new block
- `Workspace.prototype.addChangeListener` — add change listener
- `Workspace.prototype.getRootWorkspace` — get root workspace

**Events APIs:**
- `Blockly.Events` — events namespace (exists, but internal structure changed)
- `Blockly.Events.utils` — event utilities (setRecordUndo, getRecordUndo, fire, fireNow, etc.)

**Renderer APIs:**
- `Blockly.geras` — Geras renderer
- `Blockly.zelos` — Zelos renderer
- `Blockly.thrasos` — Thrasos renderer

**Variable APIs:**
- `Blockly.Variables` — variables namespace
- `Blockly.VariablesDynamic` — dynamic variables namespace
- `Blockly.VariableModel` — variable model
- `Blockly.VARIABLE_CATEGORY_NAME` — variable category name constant
- `Blockly.PROCEDURE_CATEGORY_NAME` — procedure category name constant

**Procedure APIs:**
- `Blockly.Procedures` — procedures namespace
- `Blockly.procedures` — procedures namespace (alias)

**Other:**
- `Blockly.Options` — options class
- `Blockly.Theme` — theme class
- `Blockly.Css` — CSS injection
- `Blockly.Tooltip` — tooltip system
- `Blockly.ContextMenu` — context menu system
- `Blockly.clipboard` — clipboard system
- `Blockly.Icon` — icon system
- `Blockly.icons` — icons namespace
- `Blockly.Input` — input system
- `Blockly.inputs` — inputs namespace
- `Blockly.ConnectionType` — connection type enum
- `Blockly.INPUT_VALUE` — input value constant
- `Blockly.OUTPUT_VALUE` — output value constant
- `Blockly.PREVIOUS_STATEMENT` — previous statement constant
- `Blockly.NEXT_STATEMENT` — next statement constant
- `Blockly.Trashcan` — trashcan component
- `Blockly.ZoomControls` — zoom controls component
- `Blockly.Toolbox` — toolbox component
- `Blockly.FieldNavigationPolicy` — field navigation policy
- `Blockly.FocusableTreeTraverser` — focusable tree traverser
- `Blockly.ComponentManager` — component manager
- `Blockly.ConnectionChecker` — connection checker
- `Blockly.ConnectionDB` — connection database
- `Blockly.getFocusManager` — focus manager
- `Blockly.getSelected` — get selected item
- `Blockly.hasBubble` — check for bubble
- `Blockly.hideChaff` — hide chaff
- `Blockly.isBoundedElement` — check if bounded element
- `Blockly.isCopyable` — check if copyable
- `Blockly.isDeletable` — check if deletable
- `Blockly.fieldRegistry` — field registry
- `Blockly.registry` — registry system
- `Blockly.config` — configuration
- `Blockly.constants` — constants
- `Blockly.browserEvents` — browser events
- `Blockly.renderManagement` — render management
- `Blockly.setParentContainer` — set parent container
- `Blockly.uiPosition` — UI position
- `Blockly.workspaceAudio` — workspace audio
- `Blockly.blockAnimations` — block animations
- `Blockly.blockRendering` — block rendering
- `Blockly.WorkspaceCommentNavigationPolicy` — workspace comment navigation policy

### ❌ Confirmed Absent in v13.5.1 (Fork-Only Features)

**AddSub Machinery (CRITICAL):**
- `Blockly.Block.prototype.appendAddSubGroup` — append add/sub group
- `Blockly.Block.prototype.appendAddSubStatement` — append add/sub statement
- `Blockly.Block.prototype.appendAddSubNamed` — append add/sub named
- `Blockly.Block.prototype.updateAddSubGroupShape` — update add/sub group shape
- `Blockly.Block.prototype.updateAddSubStatementShape` — update add/sub statement shape
- `Blockly.Block.prototype.updateAddSubNamedShape` — update add/sub named shape
- `Blockly.Block.prototype.domToMutationAddSub*` — deserialize add/sub mutation state
- `Blockly.Block.prototype.mutationToDomAddSub*` — serialize add/sub mutation state

**Field/Icon System:**
- `Blockly.FieldClickImage` — custom field for click images (replaced by `FieldImage`)
- `Blockly.FieldLabelSerializable` — serializable label (still exists, but different API)

**Constants/Enums:**
- `Blockly.mainWorkspace` — main workspace (replaced by `Blockly.getMainWorkspace()`)
- `Blockly.BUMP_DELAY` — bump delay constant
- `Blockly.ALIGN_RIGHT` — alignment constant (replaced by `Blockly.inputs.Align.RIGHT`)
- `Blockly.ORDER_ATOMIC` — order atomic constant
- `Blockly.ORDER_NONE` — order none constant
- `Blockly.NAME_TYPE` — name type constant
- `Blockly.Variables.NAME_TYPE` — variables name type constant
- `Blockly.Renderer` — renderer namespace (replaced by `Blockly.geras`, `Blockly.zelos`, `Blockly.thrasos`)
- `Blockly.renderers` — renderers namespace
- `Blockly.Gerber` — Gerber renderer (replaced by `Blockly.geras`)
- `Blockly.gerber` — gerber renderer (alias)
- `Blockly.Zen` — Zen renderer
- `Blockly.zen` — zen renderer (alias)
- `Blockly.Classic` — Classic renderer
- `Blockly.classic` — classic renderer (alias)
- `Blockly.LOCALE` — locale constant
- `Blockly.locale` — locale constant (alias)
- `Blockly.EN` — English locale constant
- `Blockly.en` — English locale constant (alias)
- `Blockly.Msg.EN` — English messages constant
- `Blockly.Msg.en` — English messages constant (alias)

**Events System (MAJOR RESTRUCTURE):**
- `Blockly.Events.Change` — change event (gone, replaced by new event system)
- `Blockly.Events.BlockChange` — block change event
- `Blockly.Events.BlockCreate` — block create event
- `Blockly.Events.BlockDelete` — block delete event
- `Blockly.Events.BlockMove` — block move event
- `Blockly.Events.fire` — fire event (moved to `Blockly.Events.utils.fire`)
- `Blockly.Events.setGroup` — set event group (moved to `Blockly.Events.utils`)
- `Blockly.Events.getGroup` — get event group (moved to `Blockly.Events.utils`)
- `Blockly.Events.isEnabled` — check if events enabled (moved to `Blockly.Events.utils`)
- `Blockly.Events.setRecordUndo` — set record undo (moved to `Blockly.Events.utils`)
- `Blockly.Events.getRecordUndo` — get record undo (moved to `Blockly.Events.utils`)
- `Blockly.Events.fireNow` — fire now (moved to `Blockly.Events.utils`)
- `Blockly.Events.filter` — filter events (moved to `Blockly.Events.utils`)
- `Blockly.Events.clearAll` — clear all events (moved to `Blockly.Events.utils`)
- `Blockly.Events.undo` — undo event (moved to `Blockly.Events.utils`)
- `Blockly.Events.redo` — redo event (moved to `Blockly.Events.utils`)
- `Blockly.Events.clearUndoStack` — clear undo stack (moved to `Blockly.Events.utils`)
- `Blockly.Events.clearRedoStack` — clear redo stack (moved to `Blockly.Events.utils`)
- `Blockly.Events.canUndo` — check if can undo (moved to `Blockly.Events.utils`)
- `Blockly.Events.canRedo` — check if can redo (moved to `Blockly.Events.utils`)
- `Blockly.Events.setActive` — set active (moved to `Blockly.Events.utils`)
- `Blockly.Events.isActive` — check if active (moved to `Blockly.Events.utils`)
- `Blockly.Events.setTransactionGroup` — set transaction group (moved to `Blockly.Events.utils`)
- `Blockly.Events.getTransactionGroup` — get transaction group (moved to `Blockly.Events.utils`)
- `Blockly.Events.Abstract` — abstract event class
- `Blockly.Events.Event` — event class (still exists as `Blockly.Event`)

**Other:**
- `Blockly.Clipboard` — clipboard (replaced by `Blockly.clipboard`)
- `Blockly.Scratchpad` — scratchpad
- `Blockly.AST` — AST utilities
- `Blockly.ast` — AST utilities (alias)
- `Blockly.ConnectionTypes` — connection types (replaced by `Blockly.ConnectionType`)
- `Blockly.FieldType` — field type
- `Blockly.FieldTypes` — field types (alias)
- `Blockly.cleanUp` — clean up (moved to `Workspace.prototype.cleanUp`)
- `Blockly.android` — Android utilities
- `Blockly.appendAddSubGroup` — append add/sub group (top-level)
- `Blockly.appendAddSubStatement` — append add/sub statement (top-level)
- `Blockly.appendAddSubNamed` — append add/sub named (top-level)

## Porting Strategy

### Phase 2A: Dependency Swap

1. **Remove old dependencies:**
   ```bash
   pnpm remove node-blockly snapsvg imports-loader
   ```

2. **Remove pnpm patches:**
   - Delete `patches/` directory
   - Remove `patchedDependencies` from `pnpm-workspace.yaml`

3. **Install new dependencies:**
   ```bash
   pnpm add blockly@^13
   ```

4. **Remove snap-global.js:**
   - Delete `src/lib/snap-global.js`
   - Remove `window.Snap` from `App.jsx`

### Phase 2B: Core Blockly Wiring (`src/blockly.js`)

**Current:**
```javascript
// Old: loads browser-raw.js stub + bi registrations + addSelect patch
import 'node-blockly/browser-raw.js';
// ... custom registrations
```

**New:**
```javascript
// New: loads v13 core + blocks + javascript generator + locale
import * as Blockly from 'blockly/core';
import 'blockly/blocks';
import 'blockly/javascript';
import { Msg } from 'blockly/msg/en';

// Set up Blockly namespace
window.Blockly = Blockly;
Blockly.Msg = Msg;

// Register custom blocks
import './lib/bi_blockly/blocks/bi_blockly';

// Set up JavaScript generator
import './lib/bi_blockly/generators/javascript/bi_blockly';

export default Blockly;
```

**Key Changes:**
- Replace `node-blockly/browser-raw.js` with modular imports
- Use `Blockly.Msg` from `blockly/msg/en` (or load via `setLocale`)
- Remove `addSelect` patch (no longer needed)
- Use `Blockly.getMainWorkspace()` instead of `Blockly.mainWorkspace`

### Phase 2C: Block Definitions (`src/lib/bi_blockly/blocks/bi_blockly.js`)

**Critical Port: AddSub Machinery**

The 9 blocks using `appendAddSub*` methods must be ported. Strategy:

1. **Extract AddSub implementations** from fork bundle (`blockly_compressed_browser.js:1153-1204`)
2. **Create compatibility module** (`src/lib/addsub.js`) that implements:
   - `appendAddSubGroup(block, ...)`
   - `appendAddSubStatement(block, ...)`
   - `appendAddSubNamed(block, ...)`
   - `updateAddSubGroupShape(block, ...)`
   - `updateAddSubStatementShape(block, ...)`
   - `updateAddSubNamedShape(block, ...)`
   - `domToMutationAddSubGroup(block, xml)`
   - `mutationToDomAddSubGroup(block)`
   - `domToMutationAddSubStatement(block, xml)`
   - `mutationToDomAddSubStatement(block)`
   - `domToMutationAddSubNamed(block, xml)`
   - `mutationToDomAddSubNamed(block)`

3. **Port block definitions:**
   - Replace `goog.provide`/`goog.require` with ES6 imports
   - Replace `Blockly.Blocks.math.HUE` with local constant `const MATH_HUE = 230`
   - Replace `Blockly.Blocks.logic.HUE` with local constant `const LOGIC_HUE = 210`
   - Replace `Blockly.Msg.*` with v13 Msg keys (should be same)
   - Replace `this.appendAddSubGroup(...)` with imported `appendAddSubGroup(this, ...)`
   - Replace `this.appendAddSubStatement(...)` with imported `appendAddSubStatement(this, ...)`
   - Replace `this.appendAddSubNamed(...)` with imported `appendAddSubNamed(this, ...)`

4. **FieldClickImage replacement:**
   - Use `Blockly.FieldImage` instead of `Blockly.FieldClickImage`
   - Or create custom field if `FieldClickImage` has unique behavior

### Phase 2D: Generator Registrations (`src/lib/bi_blockly/generators/javascript/bi_blockly.js`)

**Key Changes:**

1. **Generator object:**
   - Old: `Blockly.JavaScript.*`
   - New: `Blockly.JavaScript` (still exists, but may need adjustment)
   - Or: `Blockly.javascriptGenerator` (if using modular import)

2. **Variable database:**
   - Old: `variableDB_.getName(...)`
   - New: `nameDB_.getName(...)` (renamed)
   - Or: `Blockly.Names` instance

3. **Statement prefix:**
   - Old: `Blockly.Generator.prototype.STATEMENT_PREFIX`
   - New: `Blockly.JavaScript.STATEMENT_PREFIX` (instance property, not prototype)

4. **Name type:**
   - Old: `Blockly.Variables.NAME_TYPE`
   - New: `Blockly.Names.NameType.VARIABLE` (or similar)

5. **Generator registrations:**
   - Old: `Blockly.JavaScript[blockType] = function(block) { ... }`
   - New: `Blockly.JavaScript.forBlock[blockType] = function(block) { ... }`

### Phase 2E: Blockly Component (`src/components/Blockly1.jsx`)

**Key Changes:**

1. **Remove `svgResize` calls:**
   - Old: `Blockly.svgResize(workspace)`
   - New: `Blockly.svgResize()` (no argument, or use workspace instance method)

2. **Update `Blockly.inject` options:**
   - Check if any options changed between v8 and v13
   - Update renderer name if needed (`'geras'` instead of `'gerber'`)

3. **Update toolbox XML:**
   - Check if any block types changed
   - Update `maps_*` and `controls_forEachKey` references if needed

### Phase 2F: XML/JSON Utilities (`src/lib/js2blocks.js`)

**Key Changes:**

1. **`domToWorkspace` argument order:**
   - Old: `Blockly.Xml.domToWorkspace(workspace, xml)`
   - New: `Blockly.Xml.domToWorkspace(xml, workspace)` (SWAPPED)

2. **`cleanUp_` → `cleanUp`:**
   - Old: `workspace.cleanUp_()`
   - New: `workspace.cleanUp()`

3. **`goog.dom.createDom`:**
   - Old: `goog.dom.createDom(tagName, attributes, ...children)`
   - New: Use `Blockly.utils.xml.createDom` or direct DOM API

4. **`Blockly.mainWorkspace`:**
   - Old: `Blockly.mainWorkspace`
   - New: `Blockly.getMainWorkspace()`

5. **`topBlocks_`:**
   - Old: `workspace.topBlocks_`
   - New: `workspace.getTopBlocks()`

6. **`parseCode` catch path:**
   - Old: crashes on empty `topBlocks_` (js2blocks.js:1584)
   - New: should work correctly with `getTopBlocks()`

### Phase 2G: Test Helpers (`test/helpers/blockly-stack.js`)

**Key Changes:**

1. **Blockly stack assembly:**
   - Update to use v13 imports
   - Update `Blockly.Workspace` constructor if needed
   - Update `cleanUp_` shim to `cleanUp`

2. **domToWorkspace argument order:**
   - Update all calls to use new argument order

3. **goog.dom.createDom:**
   - Update to use v13 DOM API

### Phase 2H: Setup Tests (`src/setupTests.jsx`)

**Key Changes:**

1. **Blockly mock:**
   - Update `vi.mock('./blockly')` stub to match new API surface
   - Update `Blockly.Workspace` mock
   - Update `Blockly.Xml` mock
   - Update `Blockly.Msg` mock

## Execution Order

1. **Phase 2A**: Dependency swap (remove old, install new)
2. **Phase 2B**: Core Blockly wiring (`src/blockly.js`)
3. **Phase 2C**: Block definitions (`src/lib/bi_blockly/blocks/bi_blockly.js`) — **CRITICAL**
4. **Phase 2D**: Generator registrations (`src/lib/bi_blockly/generators/javascript/bi_blockly.js`)
5. **Phase 2E**: Blockly component (`src/components/Blockly1.jsx`)
6. **Phase 2F**: XML/JSON utilities (`src/lib/js2blocks.js`)
7. **Phase 2G**: Test helpers (`test/helpers/blockly-stack.js`)
8. **Phase 2H**: Setup tests (`src/setupTests.jsx`)
9. **Validation**: Run `pnpm run build && pnpm vitest run`
10. **Golden tests**: Verify snapshots reproduce (regenerate only if deliberate)
11. **fix1 characterization**: Verify test fails on purpose if behavior changes
12. **Commit**: Commit changes to `phase-2-blockly13` branch

## Risk Mitigation

### High-Risk Items

1. **AddSub Machinery Port**
   - **Risk**: Complex custom machinery may not port cleanly
   - **Mitigation**: Extract exact implementations from fork bundle, create compatibility module, test each block individually

2. **Events System Restructure**
   - **Risk**: Event system completely restructured, may break change listeners
   - **Mitigation**: Use `Blockly.Events.utils` for event operations, test event firing

3. **Generator API Changes**
   - **Risk**: Generator API may have changed subtly
   - **Mitigation**: Test each generator registration individually, verify output matches snapshots

4. **domToWorkspace Argument Order**
   - **Risk**: Argument order swapped, may load zero blocks if wrong
   - **Mitigation**: Update all calls, test XML loading

5. **FieldClickImage Replacement**
   - **Risk**: Custom field may have unique behavior not in `FieldImage`
   - **Mitigation**: Test field behavior, create custom field if needed

### Testing Strategy

1. **Build test**: `pnpm run build` must succeed
2. **Unit tests**: `pnpm vitest run` must pass (41 tests)
3. **Golden tests**: Snapshots must reproduce (regenerate only if deliberate)
4. **fix1 characterization**: Test must fail on purpose if behavior changes
5. **Manual browser QA**: Test toolbox drag/zoom, open sample, SYNC, RUN, generate code

## Rollback Plan

If porting fails:
1. Revert to `phase-2-blockly13` branch at `4fbb648`
2. Document what failed and why
3. Consider alternative approach (e.g., keep old node-blockly, upgrade other deps)

## Timeline Estimate

- **Phase 2A**: 30 minutes (dependency swap)
- **Phase 2B**: 1 hour (core wiring)
- **Phase 2C**: 4-6 hours (AddSub machinery port — **CRITICAL PATH**)
- **Phase 2D**: 2 hours (generator registrations)
- **Phase 2E**: 1 hour (Blockly component)
- **Phase 2F**: 2 hours (XML/JSON utilities)
- **Phase 2G**: 1 hour (test helpers)
- **Phase 2H**: 1 hour (setup tests)
- **Validation**: 2 hours (build, tests, golden tests)
- **Total**: 14-18 hours

## Next Steps

1. **Confirm strategy** with user
2. **Extract AddSub implementations** from fork bundle
3. **Create compatibility module** (`src/lib/addsub.js`)
4. **Execute Phase 2A** (dependency swap)
5. **Execute Phase 2B-H** in order
6. **Validate** and commit