// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

import React, { Component } from 'react';
import { IDEContext } from '../ide/context.jsx';
//import BlocklyEditor from 'react-blockly-component';
//import Blockly from '../blockly';

//var blockly1_this
// Dark Blockly theme (WISHLIST dark/light), built lazily from the built-in
// Classic theme so block colours are inherited; only the component styles
// (workspace / toolbox / flyout / scrollbar / cursor) go dark. Cached at
// module scope so toggling does not redefine it.
let darkTheme = null;

class Blockly1 extends Component {
  // Phase 0 (MODULARIZATION.md §6): the IDE instance replaces the
  // window._BIDE global; contextType hands it to componentDidMount.
  // NOTE: without contextType, React gives `this.context` an empty object
  // ({}), not null — so the `|| window._BIDE` fallback below only helps
  // when contextType is set and no provider is mounted (then it is null).
  static contextType = IDEContext;
  //  updateWorkspace(e){
  //    let Blockly = window.Blockly
  //    console.log("updateWorkspace");
  //    // Set this on a getCode function
  //    if(!window._BIDE.b2c_error){
  //      let blockly_code = Blockly.JavaScript.workspaceToCode(Blockly.mainWorkspace);
  //      window._BIDE.blockly_code = blockly_code;
  //      try{
  //        window._BIDE.editor2.setValue(blockly_code)
  //      }
  //      catch(e){
  //        // editor2 not opened yet.
  //      }
  //    }
  //  }
   
  componentDidMount() {
    const ide = this.context || window._BIDE;
    let Blockly = window.Blockly
    //    var toolbox = `
    //      <xml>
    //        <block type="controls_if"></block>
    //        <block type="controls_whileUntil"></block>
    //      </xml>`

    var toolbox = ide.registries.toolbox.toXml();
    var blocklyContainer = this.blocklyContainer; //document.getElementById('blocklyContainer');
    var blocklyArea = this.blocklyArea; //document.getElementById('blocklyArea');
    var blocklyDiv = this.blocklyDiv; //document.getElementById('blocklyDiv');
    var workspace = Blockly.inject(blocklyDiv,
        { toolbox: toolbox,
          zoom:
            { controls: true,
              wheel: true,
              startScale: 1.0,
              maxScale: 3,
              minScale: 0.2,
              scaleSpeed: 1.2},
          trashcan: false});
    workspace.addChangeListener(ide.updateWorkspace);
    this.workspace = workspace;
    // Dark/light theme (WISHLIST): apply the current theme at mount and
    // follow later toggles (the toolbar button calls ide.setTheme).
    this.applyTheme(ide.theme);
    this._unsubTheme = ide.bus.on('theme:changed', (payload) => {
      this.applyTheme(payload.theme);
    });
    var onresize = function(e) {
      // console.log("blocklyResize")
      // Compute the absolute coordinates and dimensions of blocklyArea.
      //var element = blocklyArea;
      // JCOA: Force blocklyArea to 100% height of container 
      blocklyArea.style.height = blocklyContainer.offsetHeight + 'px';
      
      // JCOA: We are not requiring this maybe react is solving this offset
      //      var x = 0;
      //      var y = 0;
      //      do {
      //        x += element.offsetLeft;
      //        y += element.offsetTop;
      //        element = element.offsetParent;
      //      } while (element);
      // Position blocklyDiv over blocklyArea.
      blocklyDiv.style.left = '0px' // x + 'px';
      blocklyDiv.style.top = '0px' // y + 'px';
      blocklyDiv.style.width = blocklyArea.offsetWidth + 'px';
      blocklyDiv.style.height = blocklyArea.offsetHeight + 'px';
      // v13: Blockly.common.svgResize(workspace) is the live API (the old
      // no-arg WorkspaceSvg.prototype.svgResize is gone; the global form only
      // guesses via getMainWorkspace, which this app never sets). Pass the
      // injected workspace explicitly.
      Blockly.svgResize(workspace);
    };
    //window.addEventListener('resize', onresize, false);
    ide.resize.addCallback(onresize)
    onresize();
    Blockly.svgResize(workspace);
    // Phase 1 (code pane integration): selecting/focusing the Blocks pane
    // (a) in 'on-blocks-select' mode pushes typed code into blocks first, so
    // the generated buffer below is current rather than a stale workspace,
    // and (b) copies that buffer into the JS Editor so editor and blocks
    // agree when the user moves to work on them. 'live' mode already synced
    // while typing, so its buffer is current and only the copy runs.
    this._onBlocksSelect = function () {
      if (ide.syncMode === 'on-blocks-select') ide.syncBlocks();
      ide.applyGeneratedToEditor();
    };
    blocklyContainer.addEventListener('pointerdown', this._onBlocksSelect);
    blocklyContainer.addEventListener('focusin', this._onBlocksSelect);
  }
  // Dark/light theme (WISHLIST). 'dark' swaps in a Classic-derived theme with
  // dark component styles; anything else restores Classic. No-op before the
  // workspace exists or when the theme API is unavailable, so a bare/headless
  // stack never throws.
  applyTheme(theme) {
    const Blockly = window.Blockly;
    const ws = this.workspace;
    if (!ws || typeof ws.setTheme !== 'function' || !Blockly) return;
    if (theme === 'dark') {
      if (
        !darkTheme &&
        Blockly.Theme &&
        Blockly.Themes &&
        Blockly.Themes.Classic
      ) {
        darkTheme = Blockly.Theme.defineTheme('bide-dark', {
          base: Blockly.Themes.Classic,
          name: 'bide-dark',
          componentStyles: {
            workspaceBackgroundColour: '#1e1e1e',
            toolboxBackgroundColour: '#252526',
            toolboxForegroundColour: '#e6e6e6',
            flyoutBackgroundColour: '#2d2d30',
            flyoutForegroundColour: '#cccccc',
            scrollbarColour: '#797979',
            cursorColour: '#d0d0d0',
          },
        });
      }
      if (darkTheme) ws.setTheme(darkTheme);
    } else {
      const classic = Blockly.Themes && Blockly.Themes.Classic;
      ws.setTheme(classic); // undefined -> Blockly defaults to Classic
    }
  }
  componentWillUnmount() {
    const container = this.blocklyContainer;
    if (container && this._onBlocksSelect) {
      container.removeEventListener('pointerdown', this._onBlocksSelect);
      container.removeEventListener('focusin', this._onBlocksSelect);
    }
    if (this._unsubTheme) this._unsubTheme();
  }
  render() {
    var styleDiv = {
      width: "100%",
      height: "100%",
      //flex: 1,
      //display: "flex"
    }
    var styleBArea = {
      //height: "100", // Add flex to go 100%
      //width: "100%",
      //height: "100%",
      //flex: 1
    }
    var styleBDiv = {
      position: "absolute"
    }
    return(
      <div id="blocklyContainer" ref={ref => this.blocklyContainer = ref} style={styleDiv}>
        <div id="blocklyArea" ref={ref => this.blocklyArea = ref} style={styleBArea}></div>
        <div id="blocklyDiv" ref={ref => this.blocklyDiv = ref} style={styleBDiv}></div>
      </div>
    );
  }
}

export default Blockly1;
