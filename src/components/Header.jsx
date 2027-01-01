// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

import React, { Component } from 'react';
import { version } from '../version.json';
import { IDEContext } from '../ide/context.jsx';

// Phase 0 (MODULARIZATION.md §6 item 4): open/save go through the file
// adapter registry instead of hardcoded .js handling. The javascript target
// registers the default adapter (ide/targets/javascript.js); a pack targeting
// another language registers its own (extensions, accept, save, open).
class Header extends Component {
  // Phase 0: the IDE instance replaces window._BIDE.
  static contextType = IDEContext;
  // Phase 1 (code pane integration): the "Save JS Generated" button is gone —
  // the merged code pane is a single document, so there is one save path
  // (adapter.save writes ide.code). The adapter keeps its saveGenerated()
  // method for packs that still distinguish source from generated output.
  save() {
    // Debug console noise removed (Phase 3 pass over §4 step 6 leftovers).
    const ide = this.context || window._BIDE;
    const adapter = ide.registries.files.active;
    if (adapter) adapter.save(ide);
  }
  // New: blank the document and the blocks (ide.newProgram). No file adapter
  // involvement — this is a reset, not a file operation.
  newProgram() {
    const ide = this.context || window._BIDE;
    ide.newProgram();
  }
  open() {
    var openFile = document.getElementById('open-js-file');
    openFile.click()
    //this.openFileInput.click()
  }
  // Arrow property: addEventListener below does not bind `this` (the old
  // method worked only because it touched window._BIDE, never this).
  openjs = (event) => {
    const ide = this.context || window._BIDE;
    const adapter = ide.registries.files.active;
    var input = event.target;
    var reader = new FileReader();
    reader.onload = function(){
      if (adapter) adapter.open(ide, reader.result, input.files[0]);
    }
    reader.readAsText(input.files[0]);
  };
  componentDidMount() {
    var openFile = document.getElementById('open-js-file');
    openFile.addEventListener('change', this.openjs, false);
    //this.openFileInput.addEventListener('change', this.openjs, false);
  }
  render() {
    const ide = this.context || window._BIDE;
    const adapter = ide.registries.files.active;
    const accept = adapter && adapter.accept ? adapter.accept : '.js';
    return (
      <div>
        <input id="open-js-file" type="file" name="openjsfile" accept={accept} style={{display: "none"}} ref={ref => this.openFileInput = ref} />
        <button onClick={this.newProgram.bind(this)}>New</button>
        <button onClick={this.open}>Open</button>
        <button onClick={this.save.bind(this)}>Save</button>
        <span><b> BlocksIDE</b> (Alpha) {version} by Juan Carlos Orozco.</span>
      </div>
    );
  }
}

export default Header;