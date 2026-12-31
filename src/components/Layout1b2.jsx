// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

import React, { Component } from 'react';
import Tabs2 from "./Tabs2.jsx"
import { IDEContext } from '../ide/context.jsx';

// Phase 0 (MODULARIZATION.md §6 items 1/4/6): the run/sync pipeline goes
// through the IDE instance (ide.setCode / ide.parseCode / ide.console) instead
// of window._BIDE, window.console1 and a direct js2blocks import.
// Phase 1 (code pane integration): the SYNC button is gone — the merged code
// pane (CodePane) is a single document that blocks generate into live and
// edits propagate per ide.syncMode. The toolbar keeps RUN and gains the
// sync-mode toggle.
class Layout1b2 extends Component {
  static contextType = IDEContext;
  constructor() {
    super();
    this.state = {
      syncMode: (this.context || window._BIDE).syncMode,
    };
  }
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
      //    "direct eval" build warning. The source is the JS Editor document
      //    (ide.code) — what the user sees and edits — not the regenerated
      //    blockly_code.
      var code = ide.code;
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
  render() {
    return (
      <div className="layout1b2">
        <div className="layout1b2-toolbar">
          <label>
            Sync:{' '}
            <select value={this.state.syncMode} onChange={this.onSyncModeChange}>
              <option value="live">Live</option>
              <option value="on-blocks-select">On Blocks select</option>
            </select>
          </label>
          <button onClick={this.bi_run.bind(this)}>RUN</button>
        </div>
        <Tabs2 />
      </div>
    );
  }
}

export default Layout1b2;
