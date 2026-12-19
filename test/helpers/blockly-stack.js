// Headless Blockly stack for the golden/generator suites (MIGRATION.md §5.2-5.3).
//
// Why this file assembles the stack itself instead of importing src/blockly.js:
// - src/setupTests.jsx globally vi.mock()s './blockly', so a test importing
//   src/blockly.js would receive the stub, not the engine. The suites therefore
//   register the same pieces src/blockly.js does, directly from node-blockly.
// - MIGRATION.md §5.2 sketched the node build (_blockly.js); probing showed its
//   goog.dom.createDom returns XML-shim nodes without ParentNode.append, which
//   src/lib/js2blocks.js requires (js2blocks.js:440). The browser build
//   (browser-raw.js — the very bundle the app loads) creates real DOM nodes and
//   runs under jsdom, so it is used here: the app's stack, higher fidelity,
//   still headless.
// - The app's workspace comes from Blockly.inject() (a WorkspaceSvg); a bare
//   Blockly.Workspace is used here instead. The only API the app's parseCode
//   path needs from the workspace that a bare Workspace lacks is cleanUp_(),
//   which is a WorkspaceSvg-only *visual* re-layout (moveBy/snapToGrid/resize
//   event — blockly_compressed_browser.js:1068) and cannot influence
//   workspaceToCode output. A no-op with the same name is installed so parseCode
//   runs its real code path.
//
// Phase 2 (MIGRATION.md §5): this helper is the single seam to retarget — swap
// the node-blockly imports for blockly/core and re-check the two workspace
// assumptions above (cleanUp_ shim; domToWorkspace argument order).

import Blockly from 'node-blockly/browser-raw.js';
import jsGenerator from 'node-blockly/lib/javascript_compressed';
import biBlocks from '../../src/lib/bi_blockly/blocks/bi_blockly.js';
import biBlocksJS from '../../src/lib/bi_blockly/generators/javascript/bi_blockly.js';
import { parseCode } from '../../src/lib/js2blocks.js';

// Same registration order as src/blockly.js (the app's module).
biBlocks(Blockly);
jsGenerator(Blockly);
biBlocksJS(Blockly);

// A fresh headless workspace wired the way App.jsx wires the app:
// window.Blockly + window._BIDE.updateWorkspace() (App.jsx:52-65, minus the
// editor2 sync). parseCode reads exactly these globals.
export function newHeadlessWorkspace() {
  window.Blockly = Blockly;
  window._BIDE = {
    b2c_error: false,
    blockly_code: '',
    updateWorkspace: () => {
      window._BIDE.blockly_code = Blockly.JavaScript.workspaceToCode(Blockly.mainWorkspace);
    },
  };
  const workspace = new Blockly.Workspace();
  if (typeof workspace.cleanUp_ !== 'function') {
    // See header: visual-only method, absent on a bare Workspace.
    workspace.cleanUp_ = function () {};
  }
  Blockly.mainWorkspace = workspace;
  return workspace;
}

// JS source -> parseCode -> workspaceToCode: the app's full
// editor-to-editor path. Never throws — parseCode's catch block can itself
// throw (empty topBlocks_, js2blocks.js:1584), so failures are reported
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
  const dom = Blockly.Xml.textToDom(xml);
  Blockly.Xml.domToWorkspace(workspace, dom);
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