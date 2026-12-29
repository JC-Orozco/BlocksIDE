// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

import React, { Component } from 'react';
import './App.css';
import 'react-tabs/style/react-tabs.css';
import Layout1 from './components/Layout1.jsx';
import Blockly from './blockly';
import { IDEProvider } from './ide/context.jsx';
import { createAppIDE } from './ide/app-ide.js';
import { registerBuiltinPanes } from './panes.js';

// Phase 0 (MODULARIZATION.md §6): the IDE instance replaces the old
// window._BIDE bootstrap. It is created by the entry point (index.jsx) and
// passed in as a prop; the fallbacks keep <App /> usable standalone (and in
// tests). window._BIDE / window.console1 / window.Blockly remain as shims
// during the transition (see ide/ide.js installWindowShims).
class App extends Component {
  constructor(props) {
    super(props);
    this.ide = props.ide || window._BIDE || createAppIDE();
    // Built-in panes (console1, pane1, help, JS Editor, JS Generated) are
    // registered here, not in the engine: they are app UI. register() is
    // id-keyed, so re-registration is a safe no-op.
    registerBuiltinPanes(this.ide);
  }
  // React 18: renamed from componentWillMount; identical timing (MIGRATION.md §2.3 item 2).
  UNSAFE_componentWillMount(){
    // Global scope (legacy shims; the IDE itself lives in this.ide / context)
    window.Blockly = Blockly
    window._BIDE = this.ide
  }
  componentDidMount() {
    window.addEventListener('resize', this.ide.resize.resize, false)
    this.ide.resize.resize()
    //Blockly.svgResize(Blockly.workspace);
  }
  render() {
    return (
      <IDEProvider ide={this.ide}>
        <Layout1 />
      </IDEProvider>
    );
  }
}

export default App;