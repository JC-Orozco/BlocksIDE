// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

import React, { Component } from 'react';
import Tabs2 from "./Tabs2.jsx"

// Clean interface: this pane now hosts only the editor tabs (Tabs2). The
// toolbar (Undo/Redo, sync mode, RUN) moved up to Layout1, directly below the
// top menu bar (Header) — see Toolbar.jsx — so the editor pane stays clean.
// The .layout1b2 wrapper is kept because its CSS (App.css) scopes the rules
// that make the tabs fill this split pane.
class Layout1b2 extends Component {
  render() {
    return (
      <div className="layout1b2">
        <Tabs2 />
      </div>
    );
  }
}

export default Layout1b2;