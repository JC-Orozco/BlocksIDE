// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

// Phase 0 (MODULARIZATION.md §6 items 1/5): the console pane, extracted from
// Split1a's inline div into a registered pane. It owns the legacy DOM slot
// ide.console1 (window._BIDE.console1 via the shim) that the console API
// writes to.

import React, { Component } from 'react';
import { IDEContext } from '../ide/context.jsx';

class ConsolePane extends Component {
  static contextType = IDEContext;
  componentDidMount() {
    const ide = this.context || window._BIDE;
    ide.console1 = this.console1;
  }
  render() {
    const ide = this.context || window._BIDE;
    return (
      <div className="console-pane">
        <div className="console-pane-toolbar">
          <span>console1:</span>
          <button onClick={ide.console.clear}>Clear</button>
        </div>
        <div id='console1' ref={ref => this.console1 = ref} />
      </div>
    );
  }
}

export default ConsolePane;