// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

import React, { Component } from 'react';
import SplitPane from "react-split-pane";
import Tabs1 from "./Tabs1.jsx"
import Layout1b2 from "./Layout1b2.jsx"
import { IDEContext } from '../ide/context.jsx';

// Phase 0 (MODULARIZATION.md §6 item 1): the IDE instance replaces
// window._BIDE (the resize callback comes from the instance).
class Split1b extends Component {
  static contextType = IDEContext;
  resize() {
    try{
      (this.context || window._BIDE).resize.resize()
    } catch(err) {
      console.log(err)
    }
  }
  render() {
    return (
      <SplitPane onChange={this.resize} split="horizontal" minSize={150} defaultSize={'40vh'}>
        <Tabs1 />
        <Layout1b2 />
      </SplitPane>
    );
  }
}

export default Split1b;