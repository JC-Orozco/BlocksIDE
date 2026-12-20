// Headless Blockly stack for the golden/generator suites (MIGRATION.md §5.2-5.3).
//
// Phase 2 (MIGRATION.md §5): Retargeted from node-blockly to blockly@^13.
// Key changes:
// - Blockly namespace assembled from v13 named exports (ESM) or CJS default
// - Blockly.JavaScript set from javascriptGenerator
// - Blockly.Msg populated from blockly/msg/en
// - AddSub compatibility machinery installed via src/lib/addsub.js
// - Blockly.getMainWorkspace() overridden on the facade: v13 tracks the main
//   workspace internally (set by inject()); headless tests have no injection,
//   so the facade function is retargeted at the fresh bare Workspace.
// - cleanUp: v13 removed it from Workspace entirely (auto re-layout); the
//   guarded no-op keeps parseCode running its real code path.
// - domToWorkspace arg order swapped: (workspace, xml) → (xml, workspace)
// - Xml.textToDom removed in v13 → DOMParser here (jsdom provides it)
//
// Why this file assembles the stack itself instead of importing src/blockly.js:
// - src/setupTests.jsx globally vi.mock()s './blockly', so a test importing
//   src/blockly.js would receive the stub, not the engine. The suites therefore
//   register the same pieces src/blockly.js does, directly from blockly@13.
// - The app's workspace comes from Blockly.inject() (a WorkspaceSvg); a bare
//   Blockly.Workspace is used here instead. It cannot influence workspaceToCode
//   output, so the golden/generator results are unaffected.

import * as core from 'blockly/core';
import 'blockly/blocks';
import { javascriptGenerator } from 'blockly/javascript';
import * as enMessages from 'blockly/msg/en';
import { installAddSub } from '../../src/lib/addsub.js';
import { installGeneratorCompat } from '../../src/lib/generator-compat.js';
import biBlocks from '../../src/lib/bi_blockly/blocks/bi_blockly.js';
import biBlocksJS from '../../src/lib/bi_blockly/generators/javascript/bi_blockly.js';
import { installForkBlocks } from '../../src/lib/fork-blocks.js';
import { parseCode } from '../../src/lib/js2blocks.js';

// Assemble the classic mutable Blockly namespace (same pattern as src/blockly.js).
// In the browser build `core.default` is absent, so `{ ...core }` is a detached
// copy; all app registrations go through this one facade consistently (the
// engine's own block/generator internals read the real object for blockly/blocks'
// standard blocks only — bi_* and fork blocks live entirely on the facade).
const Blockly = core.default || { ...core };
Blockly.JavaScript = javascriptGenerator;
Object.assign(Blockly.Msg, enMessages);

// Install AddSub compatibility machinery
installAddSub(Blockly);

// Install generator compatibility shims (verbatim comment emission)
installGeneratorCompat(Blockly);

// Same registration order as src/blockly.js (the app's module).
biBlocks(Blockly);
biBlocksJS(Blockly);

// Fork's custom "standard" blocks (AddSub lists_create_with override + maps_*).
installForkBlocks(Blockly);

// v13: getMainWorkspace() returns the workspace captured by inject(). Headless
// tests never inject, so retarget the facade function at the current workspace.
let currentWorkspace = null;
Blockly.getMainWorkspace = () => currentWorkspace;

// A fresh headless workspace wired the way App.jsx wires the app:
// window.Blockly + window._BIDE.updateWorkspace() (App.jsx:52-65, minus the
// editor2 sync). parseCode reads exactly these globals.
export function newHeadlessWorkspace() {
  window.Blockly = Blockly;
  const workspace = new Blockly.Workspace();
  if (typeof workspace.cleanUp !== 'function') {
    // See header: v13 removed cleanUp from Workspace; parseCode guards it.
    workspace.cleanUp = function () {};
  }
  currentWorkspace = workspace;
  window._BIDE = {
    b2c_error: false,
    blockly_code: '',
    updateWorkspace: () => {
      window._BIDE.blockly_code = Blockly.JavaScript.workspaceToCode(
        Blockly.getMainWorkspace()
      );
    },
  };
  return workspace;
}

// JS source -> parseCode -> workspaceToCode: the app's full
// editor-to-editor path. Never throws — parseCode's catch block can itself
// throw (empty getTopBlocks(), js2blocks.js), so failures are reported
// through the returned object instead.
export function roundtrip(source) {
  const workspace = newHeadlessWorkspace();
  let parseError = null;
  try {
    parseCode(source);
  } catch (e) {
    parseError = e;
  }
  return {
    code: window._BIDE.blockly_code,
    blockCount: workspace.getTopBlocks(true).length,
    b2cError: window._BIDE.b2c_error,
    parseError,
  };
}

// Blockly XML -> workspace -> generated JS (generator unit tests).
// NOTE: domToWorkspace silently ignores structurally invalid XML (e.g. a
// <next> that is a sibling of the statement's last block instead of a child
// of it), so every caller must assert blockCount. MIGRATION §7.2: the old
// bundle is domToWorkspace(workspace, xml); modern Blockly swaps the
// arguments — a missed swap at a call site silently loads zero blocks, which
// a blockCount assertion catches.
export function xmlToCode(xml) {
  const workspace = newHeadlessWorkspace();
  // v13 removed Xml.textToDom; DOMParser (jsdom) replaces it. Mirror the
  // engine's own textToDom: text/xml first, text/html fallback.
  let dom = new DOMParser().parseFromString(xml, 'text/xml').documentElement;
  if (!dom || dom.getElementsByTagName('parsererror').length) {
    dom = new DOMParser().parseFromString(xml, 'text/html').body.firstChild;
  }
  // Phase 2 (MIGRATION.md §5): domToWorkspace arg order swapped (xml, workspace)
  Blockly.Xml.domToWorkspace(dom, workspace);
  return {
    code: Blockly.JavaScript.workspaceToCode(workspace),
    blockCount: workspace.getTopBlocks(true).length,
  };
}

// Conservative normalization for comparisons/snapshots: strip trailing
// whitespace per line and trim the whole string. Internal indentation and
// spacing are generator quirks that must be preserved (e.g. `export   var`,
// `case "a":  var2 = 1`), so nothing else is touched.
export function normalize(code) {
  return code.replace(/[ \t]+$/gm, '').trim();
}