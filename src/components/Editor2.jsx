// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

import React, { Component } from 'react';

// Phase 3 (MIGRATION.md §6.1 item 2): react-codemirror2 / CodeMirror 5 ->
// @uiw/react-codemirror (CodeMirror 6). Controlled `value` + `onChange(string)`;
// the legacy ide.editor2.setValue() caller (ide.updateWorkspace) is served by
// a CM6 view adapter captured via onCreateEditor.
//
// Phase 0 (MODULARIZATION.md §6 item 1): the IDE instance replaces
// window._BIDE; the 'Read Only' label that Tabs2 used to render above this
// editor moved here, so the pane registry owns the whole panel content (the
// fragment keeps the DOM identical: label div + editor div as panel children).
import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';

import { IDEContext } from '../ide/context.jsx';

class Editor2 extends Component {
  static contextType = IDEContext;
  constructor() {
    super();
    this.state = {
      code: (this.context || window._BIDE).blockly_code,
    };
    this.view = null;
  }
  updateCode(newCode) {
      this.setState({
          code: newCode,
      });
  }
  componentDidMount() {
    const ide = this.context || window._BIDE;
    // Legacy imperative surface: ide.editor2.setValue(...) (ide.updateWorkspace)
    const host = this;
    ide.editor2 = {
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
      // Fill the tab panel (a flex column, see App.css .layout1b2 rules)
      // instead of a fixed 300px, so the editor grows with its pane.
      flex: "1 1 0",
      minHeight: 0,
      width: "100%",
      display: "flex",
      padding: "0px",
    };
    return (
      <>
        <div>Read Only</div>
        <div style={style1}>
          {/* See Editor1.jsx: the wrapper div is "cm-theme-<theme>", so the
              cm-theme class is added here to make the App.css flex rules
              apply and let the editor fill its pane. */}
          <CodeMirror
            className="cm-theme"
            value={this.state.code}
            onChange={(v) => this.updateCode(v)}
            onCreateEditor={(view) => { this.view = view; }}
            editable={false}
            height="100%"
            extensions={[javascript()]}
          />
        </div>
      </>
    );
  }
}

export default Editor2;