// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

import React, { Component } from 'react';
// Needs .Reziser CSS confugurations to work
import SplitPane from "react-split-pane";
import Split1a from './Split1a.jsx';
import Split1b from './Split1b.jsx';
import { IDEContext } from '../ide/context.jsx';

// Phase 0 (MODULARIZATION.md §6 item 1): the IDE instance replaces
// window._BIDE (the resize callback comes from the instance).
class Split1 extends Component {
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
    return (
      <SplitPane onChange={this.resize} split="vertical" minSize={250} defaultSize={'50vw'}>
        <Split1a />
        <Split1b />
      </SplitPane>
    );
  }
}

export default Split1;