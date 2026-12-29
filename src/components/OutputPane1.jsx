// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

// Phase 0 (MODULARIZATION.md §6 items 1/5): the 'pane1' output pane, extracted
// from Tabs1. Generated code (eval'd by bi_run) sees the legacy globals
// window.pane1 / window.svg1, which this component keeps pointed at its DOM
// nodes; the IDE instance carries the same nodes as ide.pane1 / ide.svg1.

import React, { Component } from 'react';
import { IDEContext } from '../ide/context.jsx';

class OutputPane1 extends Component {
  static contextType = IDEContext;
  componentDidMount() {
    const ide = this.context || window._BIDE;
    ide.pane1 = this.pane1;
    ide.svg1 = this.svg1;
    window.pane1 = this.pane1;
    window.svg1 = this.svg1;
  }
  render() {
    var pane1Style = {
      height: '300px' // '100%'
    }
    return (
      <div id='pane1' style={pane1Style} ref={ref => this.pane1 = ref}>
        {/* The <svg id='svg1'> ref was commented out upstream: this.svg1
            stays undefined and window.svg1 keeps its previous value. */}
      </div>
    );
  }
}

export default OutputPane1;