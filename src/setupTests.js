// Test setup for Create React App.
// react-scripts auto-detects this file and runs it before each test suite
// (Jest `setupTestFrameworkScriptFile`). No package.json / eject change needed.
//
// These are test doubles for the browser-only pieces of App.js's module graph
// that cannot run under jsdom (the real webpack Snap.svg loader, the real
// Blockly SVG renderer, and CodeMirror). `npm run build`/`npm start` still use
// the real implementations.

// Polyfill DOM ParentNode.append(): used by src/lib/js2blocks.js and supported
// by every current browser, but absent from the old jsdom that ships with the
// Jest bundled in react-scripts 1.0.6. Guarded so it is a no-op where present.
(function polyfillAppend() {
  if (typeof global.Element === 'undefined' || global.Element.prototype.append) {
    return;
  }
  function append() {
    for (var i = 0; i < arguments.length; i++) {
      var node = arguments[i];
      this.appendChild(
        typeof node === 'string' ? global.document.createTextNode(node) : node
      );
    }
  }
  global.Element.prototype.append = append;
  if (global.Document && !global.Document.prototype.append) {
    global.Document.prototype.append = append;
  }
  if (global.DocumentFragment && !global.DocumentFragment.prototype.append) {
    global.DocumentFragment.prototype.append = append;
  }
})();

// 1) App.js loads Snap.svg through a webpack inline loader:
//      require(`imports-loader?this=>window,fix=>module.exports=0!snapsvg/dist/snap.svg.js`)
//    The `imports-loader?...!...` request is a webpack-only specifier, so Jest's
//    resolver reports "Cannot find module". A virtual stub makes the graph load.
//    The request string is inlined because babel-plugin-jest-hoist lifts this
//    call above any const/let bindings.
jest.mock(
  'imports-loader?this=>window,fix=>module.exports=0!snapsvg/dist/snap.svg.js',
  () => function SnapStub() {},
  { virtual: true }
);

// 2) App.js is the only module that imports `./blockly` (it assigns it to
//    window.Blockly; Blockly1 and js2blocks read window.Blockly). The real
//    Blockly renders SVG via APIs jsdom does not implement (getBBox,
//    getScreenCTM, createSVGPoint), so mounting the app would crash. This stub
//    provides just the surface the components touch while rendering:
//      - Blockly1: inject() / svgResize() and workspace.addChangeListener()
//      - parseCode: goog.dom.createDom(), Xml.domToWorkspace(), mainWorkspace
//      - updateWorkspace: JavaScript.workspaceToCode()
jest.mock('./blockly', () => {
  const workspace = {
    _topBlocks: [],
    get topBlocks_() {
      return this._topBlocks;
    },
    clear() {
      this._topBlocks = [];
    },
    cleanUp_() {},
    addChangeListener() {},
    getBlockById() {
      return null;
    },
  };
  return {
    mainWorkspace: workspace,
    inject: () => workspace,
    svgResize: () => {},
    goog: {
      dom: {
        // js2blocks only ever passes a tag name and then calls setAttribute(),
        // appendChild() and reads .children, all supported by real DOM nodes.
        // (babel-plugin-jest-hoist whitelists `global`, not `document`.)
        createDom: (tag) => global.document.createElement(tag),
      },
    },
    Xml: {
      domToWorkspace: () => {},
      workspaceToDom: () => global.document.createElement('xml'),
      textToDom: () => global.document.createElement('xml'),
    },
    JavaScript: {
      workspaceToCode: () => '',
      ORDER_ATOMIC: 0,
    },
    Variables: { NAME_TYPE: 'VARIABLE' },
  };
});

// 3) Editor1/Editor2 mount react-codemirror, and CodeMirror 5 measures text via
//    IE-era APIs jsdom doesn't implement (document.body.createTextRange,
//    reliable getBoundingClientRect). This stub replaces the third-party editor
//    so the app's own component tree can be smoke-tested. The app only reads
//    `editor.codeMirror` inside click handlers and a try/catch, so a small fake
//    instance surface (setValue/getValue/...) is enough. It is a class
//    component because React 15 cannot attach refs to function components.
jest.mock('react-codemirror', () => {
  const React = require('react');
  class CodeMirrorStub extends React.Component {
    constructor(props) {
      super(props);
      this.codeMirror = {
        getValue: () => (props && props.value) || '',
        setValue: () => {},
        on: () => {},
        off: () => {},
        refresh: () => {},
        focus: () => {},
        getScrollInfo: () => ({ left: 0, top: 0 }),
        setSize: () => {},
      };
    }
    render() {
      return React.createElement('div', { className: 'CodeMirror-stub' });
    }
  }
  return CodeMirrorStub;
});
