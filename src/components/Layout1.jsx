// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

import React, { Component } from 'react';
import Split1 from './Split1.jsx'
import Header from './Header.jsx'
import Toolbar from './Toolbar.jsx'

class Layout1 extends Component {
  render() {
    return (
      <div className="layout1">
        <Header />
        {/* Clean interface: the app toolbar (Undo/Redo, sync mode, RUN) sits
            directly below the top menu bar (Header), above the split panes. */}
        <Toolbar />
        {/* position:relative wrapper: the react-split-pane root is
            position:absolute with height:100% and no top/bottom, so without a
            positioned ancestor its height resolves against the viewport while
            it sits below the header, overflowing the page. This wrapper is the
            area below the header, so the split fills it exactly. */}
        <div className="layout1-split">
          <Split1 />
        </div>
      </div>
    );
  }
}

export default Layout1;
