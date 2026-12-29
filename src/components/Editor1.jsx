// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

import React, { Component } from 'react';

// Phase 3 (MIGRATION.md §6.1 item 2): react-codemirror2 / CodeMirror 5 ->
// @uiw/react-codemirror (CodeMirror 6). The component is fully controlled via
// `value` + `onChange(string)`; no editorDidMount exists, so `ide.editor1`
// keeps its legacy shape through a small imperative adapter: .setValue(text)
// dispatches a document replace and focuses, mirroring the old CM5 API used
// by the file adapter / Layout1b2.
//
// Phase 0 (MODULARIZATION.md §6 items 1/6): the code pipeline goes through the
// IDE instance (ide.setCode / ide.parseCode) instead of window._BIDE and a
// direct js2blocks import; the converter itself is an optional feature owned
// by the javascript target.
import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';

import { IDEContext } from '../ide/context.jsx';

class Editor1 extends Component {
  static contextType = IDEContext;
  constructor() {
    super();
    this.state = {
      code: (this.context || window._BIDE).code
    };
  }
  updateCode(newCode) {
    // No setState on keystrokes (see Phase-2 caret fix): UnControlled kept its
    // own buffer; here the component is controlled but state updates only what
    // the pipeline needs, keeping typing cheap.
    const ide = this.context || window._BIDE;
    ide.setCode(newCode)
    ide.parseCode(newCode)
    ide.code_prev = ide.code;
  }
  componentDidMount() {
    const ide = this.context || window._BIDE;
    // Legacy imperative surface: ide.editor1.setValue(...) callers
    // (file adapter load, Layout1b2 run-button echo). Adapter over CM6 view.
    const host = this;
    ide.editor1 = {
      get view() {
        return host.cm && host.cm.view;
      },
      setValue(text) {
        const view = host.cm && host.cm.view;
        if (!view) return;
        const changes = { from: 0, to: view.state.doc.length, insert: String(text == null ? '' : text) };
        view.dispatch({ changes });
        view.focus();
      },
      getValue() {
        const view = host.cm && host.cm.view;
        return view ? view.state.doc.toString() : '';
      },
    };
    // Check if old code == new code do not execute. Save old code
    if (ide.code_prev !== this.state.code) {
      ide.parseCode(this.state.code)
      ide.code_prev = ide.code;
    }
  }
  onChangeRef = (value) => {
    // Programmatic setValue() also fires onChange in CM6; route it through the
    // same path as typing (parse), matching the old behavior where Header's
    // load triggered a re-parse.
    this.updateCode(value);
  };
  render() {
    var style1 = {
      // Fill the tab panel (a flex column, see App.css .layout1b2 rules)
      // instead of a fixed 300px, so the editor grows with its pane.
      flex: "1 1 0",
      minHeight: 0,
      width: "100%",
      display: "flex",
      padding: "0px",
    };
    return (
      <div style={style1}>
        {/* @uiw/react-codemirror names its wrapper div "cm-theme-<theme>"
            (e.g. cm-theme-light), so the .cm-theme layout rules in App.css
            never matched and the editor collapsed to its content width.
            Adding the cm-theme class here makes those rules (flex: 1) apply
            so the editor fills its pane. */}
        <CodeMirror
          className="cm-theme"
          ref={(c) => { this.cm = c; }}
          value={this.state.code}
          onChange={this.onChangeRef}
          height="100%"
          extensions={[javascript()]}
        />
      </div>
    );
  }
}

export default Editor1;