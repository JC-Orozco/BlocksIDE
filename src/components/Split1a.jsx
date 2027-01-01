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
//
// Collapsible panels: each pane is wrapped in a .bide-pane shell — a slim
// rail (collapse button + title) above .bide-pane-body. This component owns
// the collapsed state and hands per-pane classes to react-split-pane
// (pane1ClassName/pane2ClassName); App.css carries the !important rules that
// shrink a collapsed pane to its rail (.bide-collapsed) and let the sibling
// grow into the freed space (.bide-fill). The panes stay mounted while
// collapsed, so the Blockly workspace and editor state survive a collapse
// cycle; a toggle re-runs the resize callbacks (componentDidUpdate) the same
// way a resizer drag does.
class Split1a extends Component {
  static contextType = IDEContext;
  constructor() {
    super();
    this.state = { blocksCollapsed: false, consoleCollapsed: false };
  }
  resize() {
    //console.log("Split resize")
    try{
      (this.context || window._BIDE).resize.resize()
    } catch(err) {
      console.log(err)
    }
  }
  componentDidUpdate(prevProps, prevState) {
    // Collapse/expand changes the pane geometry; re-run the resize callbacks
    // (Blockly's svgResize reads offsetHeight) after the DOM settles.
    if (
      prevState.blocksCollapsed !== this.state.blocksCollapsed ||
      prevState.consoleCollapsed !== this.state.consoleCollapsed
    ) {
      this.resize();
    }
  }
  toggle = (key) => {
    this.setState((s) => ({ [key]: !s[key] }));
  };
  render() {
    const ide = this.context || window._BIDE;
    const { blocksCollapsed, consoleCollapsed } = this.state;
    const hasCollapsed = blocksCollapsed || consoleCollapsed;
    return (
      <SplitPane
        onChange={this.resize}
        className={hasCollapsed ? 'bide-has-collapsed' : ''}
        split="horizontal"
        minSize={300}
        defaultSize={'75vh'}
        pane1ClassName={
          blocksCollapsed ? 'bide-collapsed' : (consoleCollapsed ? 'bide-fill' : '')
        }
        pane2ClassName={consoleCollapsed ? 'bide-collapsed' : ''}
      >
        <div className="bide-pane">
          <div className="bide-pane-rail">
            <button
              type="button"
              className="bide-collapse-btn"
              onClick={() => this.toggle('blocksCollapsed')}
              title={blocksCollapsed ? 'Expand the Blocks pane' : 'Collapse the Blocks pane'}
              aria-label={blocksCollapsed ? 'Expand Blocks pane' : 'Collapse Blocks pane'}
            >
              {blocksCollapsed ? '\u25B4' : '\u25BE'}
            </button>
            <span className="bide-pane-title">Blocks</span>
          </div>
          <div className="bide-pane-body">
            <Blockly1 />
          </div>
        </div>
        <div className="bide-pane">
          <div className="bide-pane-rail">
            <button
              type="button"
              className="bide-collapse-btn"
              onClick={() => this.toggle('consoleCollapsed')}
              title={consoleCollapsed ? 'Expand the Console pane' : 'Collapse the Console pane'}
              aria-label={consoleCollapsed ? 'Expand Console pane' : 'Collapse Console pane'}
            >
              {consoleCollapsed ? '\u25B4' : '\u25BE'}
            </button>
            <span className="bide-pane-title">Console</span>
          </div>
          <div className="bide-pane-body">
            <PaneHost ide={ide} area="console" />
          </div>
        </div>
      </SplitPane>
    );
  }
}

export default Split1a;