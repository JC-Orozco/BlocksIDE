// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

import React, { Component } from 'react';

// Phase 3 (MIGRATION.md §6.1 item 2): react-codemirror2 / CodeMirror 5 ->
// @uiw/react-codemirror (CodeMirror 6). Controlled `value` + `onChange(string)`;
// the legacy window._BIDE.editor2.setValue() caller (App.jsx updateWorkspace)
// is served by a CM6 view adapter captured via onCreateEditor.
import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';

class Editor2 extends Component {
  constructor() {
    super();
    this.state = {
      code: window._BIDE.blockly_code,
    };
    this.view = null;
  }
  updateCode(newCode) {
      this.setState({
          code: newCode,
      });
  }
  componentDidMount() {
    // Legacy imperative surface for App.jsx: window._BIDE.editor2.setValue(...)
    const host = this;
    window._BIDE.editor2 = {
      get view() {
        return host.view;
      },
      setValue(text) {
        if (!host.view) return;
        const changes = { from: 0, to: host.view.state.doc.length, insert: String(text == null ? '' : text) };
        host.view.dispatch({ changes });
      },
      getValue() {
        return host.view ? host.view.state.doc.toString() : '';
      },
    };
  }
  render() {
    var style1 = {
      height: "300px",
      width: "100%",
      display: "flex",
      padding: "0px",
    };
    return (
      <div style={style1}>
        <CodeMirror
          value={this.state.code}
          onChange={(v) => this.updateCode(v)}
          onCreateEditor={(view) => { this.view = view; }}
          editable={false}
          height="100%"
          extensions={[javascript()]}
        />
      </div>
    );
  }
}

export default Editor2;
