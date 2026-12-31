// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

import React, { Component } from 'react';
import { Tab, Tabs, TabList, TabPanel } from 'react-tabs';
import { IDEContext } from '../ide/context.jsx';

// Phase 0 (MODULARIZATION.md §6 item 5): the editor tabs are rendered from
// the pane registry (area 'editors'; built-in: code — the merged pane of
// Phase 1, which replaced the js-editor + js-generated tabs).
// <Tab/> and <TabPanel/> are tied together by order, so both lists come from
// the same sorted pane list. The pane is editable; the old read-only
// 'JS Generated' tab no longer exists.
class Tabs2 extends Component {
  static contextType = IDEContext;
  constructor() {
    super();
    this.state = { tabIndex: 0 };
  }
  handleSelect(index, last) {
    // Debug noise removed (Phase 1 kept the console.log; MIGRATION.md §4 step 6).
    this.setState({ tabIndex: index });
  }
  render() {
    const ide = this.context || window._BIDE;
    const panes = ide.registries.panes.list('editors');
    return (
      <Tabs onSelect={this.handleSelect.bind(this)}>
        <TabList>
          {panes.map((pane) => (
            <Tab key={pane.id}>{pane.title}</Tab>
          ))}
        </TabList>
        {panes.map((pane) => {
          const Pane = pane.component;
          return (
            <TabPanel key={pane.id}>
              <Pane />
            </TabPanel>
          );
        })}
      </Tabs>
    );
  }
}

export default Tabs2;