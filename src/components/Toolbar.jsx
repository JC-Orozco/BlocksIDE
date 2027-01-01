// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

// Clean interface: the app-level toolbar, rendered by Layout1 directly below
// the top menu bar (Header) and above the split panes. It used to live inside
// Layout1b2 (above the JS Editor tabs); moving it here keeps the editor pane
// clean and puts the primary actions (Undo/Redo, sync mode, RUN) in one bar
// under the menu.
//
// Phase 0 (MODULARIZATION.md §6 items 1/4/6): the run/sync pipeline goes
// through the IDE instance (ide.setCode / ide.parseCode / ide.console) instead
// of window._BIDE, window.console1 and a direct js2blocks import.
// Phase 1 (code pane integration): the SYNC button is gone — the merged code
// pane (CodePane) is a single document that blocks generate into live and
// edits propagate per ide.syncMode. The toolbar keeps RUN and gains the
// sync-mode toggle.
// Phase 2 (undo/redo): Undo/Redo buttons (focus-aware, see bi_undo).
// Icons + help: the actions are icon-only buttons (↩ ↪ ▶ and a ☾/☀ theme
// toggle); each carries a native `title` (the browser's hover popup) plus an
// aria-label, so the icons are self-documenting without a custom tooltip.
// The glyphs use the text variation selector (U+FE0E) where the character is
// also an emoji codepoint, so they render as monochrome text in every theme.
import React, { Component } from 'react';
import { IDEContext } from '../ide/context.jsx';

class Toolbar extends Component {
  static contextType = IDEContext;
  constructor() {
    super();
    this.state = {
      syncMode: (this.context || window._BIDE).syncMode,
      theme: (this.context || window._BIDE).theme,
    };
  }
  componentDidMount() {
    const ide = this.context || window._BIDE;
    // Keep the button label in step with the theme (it can also change from
    // elsewhere, e.g. a pack calling ide.setTheme).
    this._unsubTheme = ide.bus.on('theme:changed', (payload) => {
      this.setState({ theme: payload.theme });
    });
  }
  componentWillUnmount() {
    if (this._unsubTheme) this._unsubTheme();
  }
  toggleTheme = () => {
    const ide = this.context || window._BIDE;
    ide.setTheme(ide.theme === 'dark' ? 'light' : 'dark');
  };
  onSyncModeChange = (event) => {
    const ide = this.context || window._BIDE;
    ide.syncMode = event.target.value;
    this.setState({ syncMode: ide.syncMode });
  };
  bi_pane1_clear(){
    const pane1 = (this.context || window._BIDE).pane1 || window.pane1;
    while (pane1 && pane1.firstChild) {
      pane1.removeChild(pane1.firstChild);
    }
  }
  bi_run(){
    //console.log("bi_run")
    const ide = this.context || window._BIDE;
    try{
      //bi_console1_clear();
      ide.console.clear()
      this.bi_pane1_clear();

      // JCOA: Is there a safe eval with debug options?
      // -> Now INDIRECT eval: (0, eval) runs the code in global scope (it
      //    sees window globals like pane1/console1/SVG, not this component's
      //    closure) and is minification-safe, which clears the rolldown
      //    "direct eval" build warning.
      // The source is the JS Editor's LIVE document, read straight from the
      // CM6 view — what the user sees and edits. Not ide.code (which can lag
      // the document after a blocks -> code echo) and not the regenerated
      // blockly_code buffer. The ide.code fallback covers a pre-mount edge.
      var view = ide.editor1 && ide.editor1.view;
      var code = view ? view.state.doc.toString() : ide.code;
      // (b) dynamic import: `await` is only legal inside an async function,
      // but eval runs a script. When the generated code awaits (e.g.
      // `await import('...')`), wrap it in an async IIFE so it can run. The
      // heuristic may false-positive on the word "await" inside a string;
      // wrapping is then merely async, which these snippets tolerate.
      if (/(^|[^\w$.])await[\s(]/.test(code)) {
        code = '(async () => {\n' + code + '\n})()';
      }
      // eslint-disable-next-line
      var result = (0, eval)(code);
      // The async wrapper hands back a Promise the try/catch cannot see;
      // surface its rejections in the console like synchronous errors.
      if (result && typeof result.catch === 'function') {
        result.catch(function(err){ console.log(err) });
      }
    }
    catch(err){
      //bi_console1.value += err;
      console.log(err)
    }
  }
  // Phase 2 (undo/redo): focus-aware — undo/redo the pane the user is
  // working in. The button's mousedown preventDefault keeps that pane's
  // focus, so the editor's hasFocus is accurate here; with no editor focus
  // the workspace is the target. Each pane's undo re-propagates through the
  // normal sync path, so editor and blocks stay in step. Programmatic loads
  // (sync) never land on the Blockly undo stack (see ide.loadCode), so undo
  // steps through the user's own actions, not the IDE's reconciliation.
  bi_undo(){
    const ide = this.context || window._BIDE;
    const view = ide.editor1 && ide.editor1.view;
    if (view && view.hasFocus && typeof ide.editor1.undo === 'function') {
      ide.editor1.undo();
      return;
    }
    const ws = window.Blockly.getMainWorkspace();
    if (ws && typeof ws.undo === 'function') ws.undo();
  }
  bi_redo(){
    const ide = this.context || window._BIDE;
    const view = ide.editor1 && ide.editor1.view;
    if (view && view.hasFocus && typeof ide.editor1.redo === 'function') {
      ide.editor1.redo();
      return;
    }
    const ws = window.Blockly.getMainWorkspace();
    if (ws && typeof ws.redo === 'function') ws.redo();
  }
  render() {
    const dark = this.state.theme === 'dark';
    return (
      <div className="layout1-toolbar">
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={this.bi_undo.bind(this)}
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
        >
          {'\u21A9'}
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={this.bi_redo.bind(this)}
          title="Redo (Ctrl+Y)"
          aria-label="Redo"
        >
          {'\u21AA'}
        </button>
        <label>
          Sync:{' '}
          <select value={this.state.syncMode} onChange={this.onSyncModeChange}>
            <option value="live">Live</option>
            <option value="on-blocks-select">On Blocks select</option>
          </select>
        </label>
        <button
          type="button"
          onClick={this.bi_run.bind(this)}
          title="Run — evaluate the JS Editor code"
          aria-label="Run"
        >
          {'\u25B6\uFE0E'}
        </button>
        <button
          type="button"
          onClick={this.toggleTheme}
          title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label="Toggle dark / light mode"
        >
          {dark ? '\u2600\uFE0E' : '\u263E'}
        </button>
      </div>
    );
  }
}

export default Toolbar;