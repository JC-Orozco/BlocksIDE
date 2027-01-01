// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

// Phase 1 (code pane integration): the merged code pane. One CodeMirror
// document IS the program code: blocks generate into it live (blocks ->
// code), and edits propagate into blocks per ide.syncMode ('live' debounced
// while typing, or 'on-blocks-select' when the Blocks pane gets focus or a
// click). It supersedes Editor1 (JS Editor) and Editor2 (JS Generated, was
// read-only): both legacy adapter slots (ide.editor1 / ide.editor2) point at
// the same CM6 view, so file open/save and updateWorkspace keep working.

import React, { Component } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';
// Phase 2 (undo/redo): programmatic undo/redo for the merged code pane. The
// history() extension + historyKeymap come from basicSetup (Ctrl+Z / Ctrl+Y);
// these commands let a toolbar button undo/redo the same document.
import { undo as cmUndo, redo as cmRedo } from '@codemirror/commands';

import { IDEContext } from '../ide/context.jsx';

class CodePane extends Component {
  static contextType = IDEContext;
  constructor() {
    super();
    this.state = {
      code: (this.context || window._BIDE).code,
      theme: (this.context || window._BIDE).theme,
    };
    // Set while the adapter replaces the document (blocks -> code echo):
    // CM6 fires onChange for programmatic dispatches too, and the echo must
    // not be re-propagated into blocks.
    this._programmatic = false;
  }
  onChangeRef = (value) => {
    const ide = this.context || window._BIDE;
    this.setState({ code: value });
    if (this._programmatic) return;
    ide.setCode(value);
    ide.scheduleSync();
  };
  componentDidMount() {
    const ide = this.context || window._BIDE;
    const host = this;
    const adapter = {
      get view() {
        return host.cm && host.cm.view;
      },
      setValue(text) {
        const view = host.cm && host.cm.view;
        if (!view) return;
        const insert = String(text == null ? '' : text);
        host._programmatic = true;
        view.dispatch({
          changes: { from: 0, to: view.state.doc.length, insert },
        });
        host._programmatic = false;
        host.setState({ code: insert });
      },
      getValue() {
        const view = host.cm && host.cm.view;
        return view ? view.state.doc.toString() : '';
      },
      // Phase 2 (undo/redo): step the document's history back/forward. The
      // dispatch fires onChange (not _programmatic), so an editor undo also
      // re-propagates into blocks through the normal sync path — the two
      // panes stay in step. Returns whether a step was available.
      undo() {
        const view = host.cm && host.cm.view;
        if (!view) return false;
        return cmUndo({
          state: view.state,
          dispatch: (tr) => view.dispatch(tr),
        });
      },
      redo() {
        const view = host.cm && host.cm.view;
        if (!view) return false;
        return cmRedo({
          state: view.state,
          dispatch: (tr) => view.dispatch(tr),
        });
      },
    };
    ide.editor1 = adapter;
    ide.editor2 = adapter;
    // Legacy Editor1 mount behaviour: parse once when the mounted code
    // differs from the last parsed one (file load / remount). loadCode
    // seals the document-writing path, so the mount parse builds blocks
    // without rebuilding the document it was read from.
    if (ide.code_prev !== this.state.code) {
      ide.loadCode(this.state.code);
      ide.code_prev = ide.code;
    }
    // Re-theme the editor when the toggle flips (the CodeMirror theme prop).
    this._unsubTheme = ide.bus.on('theme:changed', (payload) => {
      this.setState({ theme: payload.theme });
    });
  }
  componentWillUnmount() {
    if (this._unsubTheme) this._unsubTheme();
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
          theme={this.state.theme}
          height="100%"
          extensions={[javascript()]}
        />
      </div>
    );
  }
}

export default CodePane;
