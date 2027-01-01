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
//
// Collapsible panels: same shell as Split1a — a rail (collapse button +
// title) above each pane's body, with per-pane classes telling App.css which
// pane is collapsed (.bide-collapsed) and which sibling must fill the freed
// space (.bide-fill). Panes stay mounted while collapsed.
class Split1b extends Component {
  static contextType = IDEContext;
  constructor() {
    super();
    this.state = { outputCollapsed: false, editorCollapsed: false };
  }
  resize() {
    try{
      (this.context || window._BIDE).resize.resize()
    } catch(err) {
      console.log(err)
    }
  }
  componentDidUpdate(prevProps, prevState) {
    // Collapse/expand changes the pane geometry; re-run the resize callbacks
    // after the DOM settles (same as a resizer drag via onChange).
    if (
      prevState.outputCollapsed !== this.state.outputCollapsed ||
      prevState.editorCollapsed !== this.state.editorCollapsed
    ) {
      this.resize();
    }
  }
  toggle = (key) => {
    this.setState((s) => ({ [key]: !s[key] }));
  };
  render() {
    const { outputCollapsed, editorCollapsed } = this.state;
    const hasCollapsed = outputCollapsed || editorCollapsed;
    return (
      <SplitPane
        onChange={this.resize}
        className={hasCollapsed ? 'bide-has-collapsed' : ''}
        split="horizontal"
        minSize={150}
        defaultSize={'40vh'}
        pane1ClassName={
          outputCollapsed ? 'bide-collapsed' : (editorCollapsed ? 'bide-fill' : '')
        }
        pane2ClassName={editorCollapsed ? 'bide-collapsed' : ''}
      >
        <div className="bide-pane">
          <div className="bide-pane-rail">
            <button
              type="button"
              className="bide-collapse-btn"
              onClick={() => this.toggle('outputCollapsed')}
              title={outputCollapsed ? 'Expand the Output pane' : 'Collapse the Output pane'}
              aria-label={outputCollapsed ? 'Expand Output pane' : 'Collapse Output pane'}
            >
              {outputCollapsed ? '\u25B4' : '\u25BE'}
            </button>
            <span className="bide-pane-title">Output</span>
          </div>
          <div className="bide-pane-body">
            <Tabs1 />
          </div>
        </div>
        <div className="bide-pane">
          <div className="bide-pane-rail">
            <button
              type="button"
              className="bide-collapse-btn"
              onClick={() => this.toggle('editorCollapsed')}
              title={editorCollapsed ? 'Expand the Editor pane' : 'Collapse the Editor pane'}
              aria-label={editorCollapsed ? 'Expand Editor pane' : 'Collapse Editor pane'}
            >
              {editorCollapsed ? '\u25B4' : '\u25BE'}
            </button>
            <span className="bide-pane-title">Editor</span>
          </div>
          <div className="bide-pane-body">
            <Layout1b2 />
          </div>
        </div>
      </SplitPane>
    );
  }
}

export default Split1b;