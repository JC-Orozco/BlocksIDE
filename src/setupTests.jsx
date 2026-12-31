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

// 2) CodePane (Phase 1 merged code pane; formerly Editor1/Editor2) mounts
//    @uiw/react-codemirror (Phase 3; CodeMirror 6).
//    CodeMirror measures text via APIs jsdom doesn't implement, so the
//    third-party editor is stubbed. The components capture the CM6 view through
//    onCreateEditor and expose the legacy window._BIDE.editorN.setValue() shape
//    via small adapters, so the stub provides a fake view with dispatch/focus.
//    MIGRATION.md §4 steps 8-9, §6.1 item 2.
vi.mock('@uiw/react-codemirror', async () => {
  const reactModule = await import('react');
  const React = reactModule.default || reactModule;
  function makeFakeView(initialValue) {
    let docText = initialValue == null ? '' : String(initialValue);
    return {
      state: {
        get doc() {
          return { length: docText.length, toString: () => docText };
        },
      },
      dispatch({ changes }) {
        if (changes && typeof changes.insert === 'string' && changes.from === 0) {
          docText = changes.insert;
        }
      },
      focus() {},
    };
  }
  function CodeMirrorStub(props) {
    const viewRef = React.useRef(null);
    React.useEffect(() => {
      viewRef.current = makeFakeView(props.value);
      if (props.onCreateEditor) props.onCreateEditor(viewRef.current, {});
    }, []);
    // Controlled updates: setValue()/value changes flow into the fake doc so
    // tests asserting generated code see current content.
    React.useEffect(() => {
      if (viewRef.current) {
        viewRef.current.dispatch({
          changes: {
            from: 0,
            to: viewRef.current.state.doc.length,
            insert: props.value == null ? '' : String(props.value),
          },
        });
      }
    }, [props.value]);
    return React.createElement('div', { className: 'CodeMirror-stub' });
  }
  return { default: CodeMirrorStub };
});