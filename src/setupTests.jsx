// Test setup for Vitest (Phase 2; ported from the CRA/Jest setupTests.js).
// Vitest loads this file before each test suite via vite.config.js
// (`test.setupFiles`). No package.json change needed.
//
// These are test doubles for the browser-only pieces of App.jsx's module graph
// that cannot run under jsdom (the real Blockly SVG renderer and CodeMirror).
// `pnpm run build`/`pnpm start` still use the real implementations.
//
// Phase 2 (MIGRATION.md §5): Updated Blockly mock to match v13 API surface:
// - mainWorkspace → getMainWorkspace()
// - cleanUp_ → cleanUp
// - topBlocks_ → getTopBlocks()
// - Removed goog.dom.createDom (no longer needed, using standard DOM API)
// - Xml.domToWorkspace arg order swapped (xml, workspace)

import { vi } from 'vitest';

// Polyfill DOM ParentNode.append(): used by src/lib/js2blocks.js and supported
// by every current browser. Modern jsdom (used by Vitest) already implements it,
// so this is a guarded no-op there; kept per MIGRATION.md §4 step 9. The old
// Jest setup referenced Node's `global`; under Vitest the jsdom globals live on
// `globalThis`, so the reference is updated (behavior identical).
(function polyfillAppend() {
  if (typeof globalThis.Element === 'undefined' || globalThis.Element.prototype.append) {
    return;
  }
  function append() {
    for (var i = 0; i < arguments.length; i++) {
      var node = arguments[i];
      this.appendChild(
        typeof node === 'string' ? globalThis.document.createTextNode(node) : node
      );
    }
  }
  globalThis.Element.prototype.append = append;
  if (globalThis.Document && !globalThis.Document.prototype.append) {
    globalThis.Document.prototype.append = append;
  }
  if (globalThis.DocumentFragment && !globalThis.DocumentFragment.prototype.append) {
    globalThis.DocumentFragment.prototype.append = append;
  }
})();

// The old snapsvg *virtual* mock (for the webpack-only imports-loader request)
// is deleted: Phase 1 loads Snap through src/lib/snap-global.js instead, which
// is a real ESM module and needs no stub. MIGRATION.md §4 step 9.

// 1) App.jsx is the only module that imports `./blockly` (it assigns it to
//    window.Blockly; Blockly1 and js2blocks read window.Blockly). The real
//    Blockly renders SVG via APIs jsdom does not implement (getBBox,
//    getScreenCTM, createSVGPoint), so mounting the app would crash. This stub
//    provides just the surface the components touch while rendering:
//      - Blockly1: inject() / svgResize() and workspace.addChangeListener()
//      - parseCode: Xml.domToWorkspace(), getMainWorkspace()
//      - updateWorkspace: JavaScript.workspaceToCode()
//    Unlike Jest, Vitest is ESM: App.jsx's `import Blockly from './blockly'`
//    reads the `.default` export, so the stub object is wrapped in `default`.
vi.mock('./blockly', () => {
  const workspace = {
    _topBlocks: [],
    getTopBlocks() {
      return this._topBlocks;
    },
    clear() {
      this._topBlocks = [];
    },
    cleanUp() {},
    addChangeListener() {},
    getBlockById() {
      return null;
    },
  };
  return {
    default: {
      getMainWorkspace: () => workspace,
      inject: () => workspace,
      svgResize: () => {},
      Xml: {
        domToWorkspace: () => {},
        workspaceToDom: () => globalThis.document.createElement('xml'),
        textToDom: () => globalThis.document.createElement('xml'),
      },
      JavaScript: {
        workspaceToCode: () => '',
        ORDER_ATOMIC: 0,
      },
      Variables: { NAME_TYPE: 'VARIABLE' },
    },
  };
});

// 2) Editor1/Editor2 mount react-codemirror2 (UnControlled). CodeMirror 5
//    measures text via IE-era APIs jsdom doesn't implement, so the third-party
//    editor is stubbed. The app captures the editor through the
//    `editorDidMount(editor)` callback (react-codemirror2 has no
//    getCodeMirror()), so the stub invokes it with a small fake instance
//    surface (setValue/getValue/...). MIGRATION.md §4 steps 8-9.
vi.mock('react-codemirror2', async () => {
  const reactModule = await import('react');
  const React = reactModule.default || reactModule;
  function CodeMirrorStub(props) {
    React.useEffect(() => {
      if (props.editorDidMount) {
        props.editorDidMount({
          getValue: () => (props && props.value) || '',
          setValue: () => {},
          on: () => {},
          off: () => {},
          refresh: () => {},
          focus: () => {},
          getScrollInfo: () => ({ left: 0, top: 0 }),
          setSize: () => {},
        });
      }
    }, []);
    return React.createElement('div', { className: 'CodeMirror-stub' });
  }
  return { UnControlled: CodeMirrorStub, Controlled: CodeMirrorStub };
});