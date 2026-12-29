// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

import React, { Component } from 'react';
// Needs .Reziser CSS confugurations to work
import SplitPane from "react-split-pane";
import Blockly1 from './Blockly1.jsx';
import PaneHost from './PaneHost.jsx';
import { IDEContext } from '../ide/context.jsx';

// Phase 0 (MODULARIZATION.md §6 items 1/5): the console area is rendered from
// the pane registry (the built-in 'console' pane owns the legacy ide.console1
// DOM slot); the resize callback comes from the IDE instance.
class Split1a extends Component {
  static contextType = IDEContext;
  resize() {
    //console.log("Split resize")
    try{
      (this.context || window._BIDE).resize.resize()
    } catch(err) {
      console.log(err)
    }
  }
  render() {
    const ide = this.context || window._BIDE;
    return (
      <SplitPane onChange={this.resize} split="horizontal" minSize={300} defaultSize={'75vh'}>
        <Blockly1 />
        <PaneHost ide={ide} area="console" />
      </SplitPane>
    );
  }
}

export default Split1a;