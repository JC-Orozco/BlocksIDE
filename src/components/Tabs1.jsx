// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

import React, { Component } from 'react';
import { Tab, Tabs, TabList, TabPanel } from 'react-tabs';
import { IDEContext } from '../ide/context.jsx';

// Phase 0 (MODULARIZATION.md §6 item 5): the output tabs are rendered from
// the pane registry (area 'output'; built-ins: pane1, help). <Tab/> and
// <TabPanel/> are tied together by order, so both lists come from the same
// sorted pane list. The pane1/svg1 legacy globals moved to OutputPane1.
class Tabs1 extends Component {
  static contextType = IDEContext;
  constructor() {
    super();
    this.state = { tabIndex: 0 };
  }
  handleSelect(index, last) {
    // Debug noise removed (Phase 3; MIGRATION.md §4 step 6 leftovers).
    this.setState({ tabIndex: index });
  }
  render() {
    const ide = this.context || window._BIDE;
    const panes = ide.registries.panes.list('output');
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

export default Tabs1;