// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

import React, { Component } from 'react';
import Tabs2 from "./Tabs2.jsx"
import { IDEContext } from '../ide/context.jsx';

// Phase 0 (MODULARIZATION.md §6 items 1/4/6): the run/sync pipeline goes
// through the IDE instance (ide.setCode / ide.parseCode / ide.console) instead
// of window._BIDE, window.console1 and a direct js2blocks import.
class Layout1b2 extends Component {
  static contextType = IDEContext;
  componentDidMount() {
    //console.log("Layout1b2")
  }
  copyEd2_Ed1(){
    //console.log("copyEd2_Ed1")
    const ide = this.context || window._BIDE;
    ide.setCode(ide.blockly_code);
    ide.editor1.setValue(ide.code);

    ide.parseCode(ide.code)
    ide.code_prev = ide.code;
  }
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
      // -> Now INDIRECT eval: (0, eval) runs the generated code in global
      //    scope (it sees window globals like pane1/console1/SVG, not this
      //    component's closure) and is minification-safe, which clears the
      //    rolldown "direct eval" build warning.
      var code = ide.blockly_code;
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
          <button onClick={this.copyEd2_Ed1.bind(this)}>SYNC: JS Editor &lt;- JS Generated</button>
          <button onClick={this.bi_run.bind(this)}>RUN: JS Generated</button>
        </div>
        <Tabs2 />
      </div>
    );
  }
}

export default Layout1b2;